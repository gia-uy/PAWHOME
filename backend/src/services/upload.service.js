import mongoose from "mongoose";

import Upload from "../models/Upload.js";

import {
  UPLOAD_PURPOSES,
  MAX_IMAGE_SIZE,
  detectImageFormat,
} from "../validators/upload.validator.js";

import {
  uploadCloudinaryImage,
  destroyCloudinaryImage,
  createChatImageAccess,
} from "./cloudinary.service.js";

const OBJECT_ID = /^[0-9a-fA-F]{24}$/;

function normalizeId(value) {
  if (value instanceof mongoose.Types.ObjectId) {
    return value.toHexString();
  }

  if (
    typeof value !== "string" ||
    !OBJECT_ID.test(value)
  ) {
    return null;
  }

  return value.toLowerCase();
}

// Chuyển Upload Model sang DTO theo hợp đồng.
function toUploadDto(upload) {
  return {
    imageId: String(upload._id),
    url: upload.purpose === "chat"
      ? null
      : upload.url,
    publicId: upload.publicId,
    purpose: upload.purpose,
    format: upload.format,
    size: upload.size,
    width: upload.width,
    height: upload.height,
    status: upload.status,
  };
}

export function createUploadService({
  UploadModel = Upload,
  AppError,
  canAccessChatImage,

  cloudinaryService = {
    uploadCloudinaryImage,
    destroyCloudinaryImage,
    createChatImageAccess,
  },

  runTransaction = (work) =>
    UploadModel.db.transaction(work),
} = {}) {

  if (typeof AppError !== "function") {
    throw new TypeError("AppError is required");
  }

  function ensureConnected() {
    if (UploadModel.db.readyState !== 1) {
      throw new Error(
        "MongoDB connection is not ready"
      );
    }
  }

  function invalidInput(field, message) {
    return new AppError(
      400,
      "VALIDATION_ERROR",
      "Dữ liệu ảnh không hợp lệ.",
      [{ field, message }]
    );
  }

  function uploadNotAvailable() {
    return new AppError(
      409,
      "UPLOAD_NOT_AVAILABLE",
      "Một hoặc nhiều ảnh không khả dụng."
    );
  }

  // ============================================
  // 1. KIỂM TRA THAM SỐ UPLOAD
  // ============================================

  function validateOptions({
    imageIds,
    userId,
    purpose,
    retainedIds = [],
    session,
  }) {
    const ownerId = normalizeId(userId);

    if (!ownerId) {
      throw new Error(
        "Invalid authenticated user ID"
      );
    }

    if (!UPLOAD_PURPOSES.includes(purpose)) {
      throw invalidInput(
        "purpose",
        "Mục đích sử dụng ảnh không hợp lệ."
      );
    }

    const maxImages = purpose === "post" ? 5 : 1;

    if (
      !Array.isArray(imageIds) ||
      imageIds.length < 1 ||
      imageIds.length > maxImages
    ) {
      throw invalidInput(
        "imageIds",
        `Phải có từ 1 đến ${maxImages} ảnh.`
      );
    }

    const ids = imageIds.map(normalizeId);

    if (
      ids.some((id) => !id) ||
      new Set(ids).size !== ids.length
    ) {
      throw invalidInput(
        "imageIds",
        "Danh sách ID ảnh không hợp lệ hoặc bị trùng."
      );
    }

    if (!Array.isArray(retainedIds)) {
      throw invalidInput(
        "retainedIds",
        "Danh sách ảnh giữ lại không hợp lệ."
      );
    }

    const retained = retainedIds.map(normalizeId);

    if (
      retained.some((id) => !id) ||
      new Set(retained).size !== retained.length ||
      retained.some((id) => !ids.includes(id))
    ) {
      throw invalidInput(
        "retainedIds",
        "Danh sách ảnh giữ lại không hợp lệ."
      );
    }

    // Ảnh chat không được tái sử dụng
    // cho một tin nhắn khác.
    if (
      purpose === "chat" &&
      retained.length > 0
    ) {
      throw uploadNotAvailable();
    }

    return {
      ids,
      ownerId,
      purpose,
      retained,
      session,
    };
  }

  // ============================================
  // 2. KIỂM TRA DANH SÁCH ẢNH
  // ============================================

  async function findValidatedUploads(options) {
    ensureConnected();

    const {
      ids,
      ownerId,
      purpose,
      retained,
      session,
    } = validateOptions(options);

    const rows = await UploadModel.find({
      _id: {
        $in: ids,
      },

      uploadedBy: ownerId,

      purpose,

      status: {
        $in: ["pending", "attached"],
      },
    })
      .session(session ?? null)
      .lean()
      .exec();

    const uploadMap = new Map(
      rows.map((upload) => [
        String(upload._id).toLowerCase(),
        upload,
      ])
    );

    // Duy trì đúng thứ tự ảnh từ imageIds.
    const uploads = ids.map((id) =>
      uploadMap.get(id)
    );

    for (let i = 0; i < uploads.length; i++) {
      const upload = uploads[i];

      if (
        !upload ||
        normalizeId(upload.uploadedBy) !== ownerId ||
        upload.purpose !== purpose
      ) {
        throw uploadNotAvailable();
      }

      const isRetained = retained.includes(ids[i]);

      if (isRetained) {
        // Ảnh cũ chỉ được giữ lại nếu đã attached.
        if (upload.status !== "attached") {
          throw uploadNotAvailable();
        }

      } else {
        // Ảnh mới bắt buộc phải pending.
        if (upload.status !== "pending") {
          throw uploadNotAvailable();
        }
      }
    }

    return {
      uploads,
      ownerId,
      purpose,
    };
  }

  // ============================================
  // 3. UPLOAD ẢNH VÀ TẠO BẢN GHI PENDING
  // ============================================

  async function createPendingUpload({
    userId,
    purpose,
    buffer,
  }) {
    ensureConnected();

    const ownerId = normalizeId(userId);

    if (!ownerId) {
      throw new Error(
        "Invalid authenticated user ID"
      );
    }

    if (!UPLOAD_PURPOSES.includes(purpose)) {
      throw invalidInput(
        "purpose",
        "Mục đích upload không hợp lệ."
      );
    }

    if (
      !Buffer.isBuffer(buffer) ||
      buffer.length === 0
    ) {
      throw invalidInput(
        "image",
        "File ảnh không hợp lệ."
      );
    }

    if (buffer.length > MAX_IMAGE_SIZE) {
      throw new AppError(
        413,
        "FILE_TOO_LARGE",
        "Dung lượng ảnh không được vượt quá 5 MB."
      );
    }

    if (!detectImageFormat(buffer)) {
      throw invalidInput(
        "image",
        "Định dạng ảnh không được hỗ trợ."
      );
    }

    // Upload ảnh lên Cloudinary trước.
    const metadata =
      await cloudinaryService.uploadCloudinaryImage({
        buffer,
        purpose,
      });

    try {
      const upload = new UploadModel({
        uploadedBy: ownerId,

        publicId: metadata.publicId,

        url: purpose === "chat"
          ? null
          : metadata.url,

        purpose,

        format: metadata.format,
        size: metadata.size,
        width: metadata.width,
        height: metadata.height,

        status: "pending",
      });

      await upload.save();

      return toUploadDto(upload);

    } catch (error) {
      // Nếu lưu MongoDB thất bại,
      // cố gắng dọn dẹp ảnh vừa upload.
      if (metadata?.publicId) {
        try {
          await cloudinaryService.destroyCloudinaryImage({
            publicId: metadata.publicId,
            purpose,
          });

        } catch {
          console.error(
            "[uploads] Failed to clean up uploaded image."
          );
        }
      }

      throw error;
    }
  }

  // ============================================
  // 4. VALIDATE UPLOADS
  // ============================================

  async function validateUploads(options) {
    const { uploads } =
      await findValidatedUploads(options);

    return uploads.map(toUploadDto);
  }

  // ============================================
  // 5. ATTACH UPLOADS
  // ============================================

  async function attachUploads(options) {

    async function execute(session) {
      const {
        uploads,
        ownerId,
        purpose,
      } = await findValidatedUploads({
        ...options,
        session,
      });

      const pendingIds = uploads
        .filter(
          (upload) => upload.status === "pending"
        )
        .map((upload) => upload._id);

      if (pendingIds.length > 0) {
        const result = await UploadModel.updateMany(
          {
            _id: {
              $in: pendingIds,
            },

            uploadedBy: ownerId,
            purpose,
            status: "pending",
          },
          {
            $set: {
              status: "attached",
            },
          },
          {
            session,
          }
        ).exec();

        if (
          result.matchedCount !== pendingIds.length ||
          result.modifiedCount !== pendingIds.length
        ) {
          throw uploadNotAvailable();
        }
      }

      return uploads.map((upload) =>
        toUploadDto({
          ...upload,
          status: "attached",
        })
      );
    }

    // Sử dụng transaction của module gọi nếu có.
    if (options.session) {
      if (
        typeof options.session.inTransaction === "function" &&
        !options.session.inTransaction()
      ) {
        throw new Error(
          "Active transaction is required"
        );
      }

      return execute(options.session);
    }

    // Nếu không có session, tạo transaction riêng.
    return runTransaction(execute);
  }

  // ============================================
  // 6. KIỂM TRA THAM CHIẾU ẢNH
  // ============================================

  async function hasUploadReference(
    imageId,
    session
  ) {
    const objectId =
      new mongoose.Types.ObjectId(imageId);

    const references = [
      {
        collection: "posts",
        filter: {
          imageIds: objectId,
        },
      },
      {
        collection: "users",
        filter: {
          avatarId: objectId,
        },
      },
      {
        collection: "messages",
        filter: {
          imageId: objectId,
        },
      },
    ];

    // Truy vấn tuần tự trong transaction.
    for (const reference of references) {
      const row = await UploadModel.db
        .collection(reference.collection)
        .findOne(
          reference.filter,
          {
            session,
            projection: {
              _id: 1,
            },
          }
        );

      if (row) {
        return true;
      }
    }

    return false;
  }

  // ============================================
  // 7. XỬ LÝ XÓA ẢNH AN TOÀN
  // ============================================

  async function removeUnusedUpload({
    imageId,
    userId,
    pendingOnly = false,
    session,
  }) {
    ensureConnected();

    const id = normalizeId(imageId);
    const ownerId = normalizeId(userId);

    if (!id) {
      throw invalidInput(
        "imageId",
        "ID ảnh không hợp lệ."
      );
    }

    if (!ownerId) {
      throw new Error(
        "Invalid authenticated user ID"
      );
    }

    // Không gọi Cloudinary khi transaction
    // nghiệp vụ vẫn chưa commit.
    if (session?.inTransaction()) {
      throw new Error(
        "Upload cleanup must run after commit"
      );
    }

    async function claimUpload(activeSession) {
      const upload = await UploadModel.findById(id)
        .session(activeSession)
        .lean()
        .exec();

      if (!upload) {
        if (pendingOnly) {
          throw new AppError(
            404,
            "NOT_FOUND",
            "Không tìm thấy ảnh."
          );
        }

        return null;
      }

      if (
        normalizeId(upload.uploadedBy) !== ownerId
      ) {
        throw new AppError(
          403,
          "FORBIDDEN",
          "Bạn không có quyền xóa ảnh này."
        );
      }

      // API xóa pending không được xóa ảnh attached.
      if (
        pendingOnly &&
        upload.status !== "pending"
      ) {
        throw uploadNotAvailable();
      }

      // Kiểm tra cả post, avatar và message.
      const referenced = await hasUploadReference(
        id,
        activeSession
      );

      if (referenced) {
        if (pendingOnly) {
          throw uploadNotAvailable();
        }

        return null;
      }

      // Đánh dấu deleted trước để ngăn attach mới.
      if (upload.status !== "deleted") {
        const result = await UploadModel.updateOne(
          {
            _id: id,
            uploadedBy: ownerId,
            status: upload.status,
          },
          {
            $set: {
              status: "deleted",
            },
          },
          {
            session: activeSession,
          }
        ).exec();

        if (
          result.matchedCount !== 1 ||
          result.modifiedCount !== 1
        ) {
          throw uploadNotAvailable();
        }
      }

      return upload;
    }

    // Hoàn thành transaction trước khi destroy.
    const upload = session
      ? await session.withTransaction(
          () => claimUpload(session)
        )
      : await runTransaction(claimUpload);

    if (!upload) {
      return {
        imageId: id,
        deleted: false,
      };
    }

    // Thử xóa tối đa hai lần.
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        await cloudinaryService.destroyCloudinaryImage({
          publicId: upload.publicId,
          purpose: upload.purpose,
        });

        return {
          imageId: id,
          deleted: true,
        };

      } catch {
        if (attempt === 1) {
          await new Promise((resolve) =>
            setTimeout(resolve, 200)
          );

          continue;
        }

        console.warn(
          "[uploads] Cleanup failed; retry required.",
          id
        );

        throw new AppError(
          500,
          "INTERNAL_ERROR",
          "Không thể hoàn tất việc dọn dẹp ảnh."
        );
      }
    }
  }

  // ============================================
  // 8. DỌN DẸP ẢNH KHÔNG CÒN SỬ DỤNG
  // ============================================

  async function cleanupUnusedUpload({
    imageId,
    userId,
    session,
  }) {
    return removeUnusedUpload({
      imageId,
      userId,
      session,
    });
  }

  // ============================================
  // 9. XÓA ẢNH PENDING
  // ============================================

  async function deletePendingImage({
    imageId,
    userId,
  }) {
    const result = await removeUnusedUpload({
      imageId,
      userId,
      pendingOnly: true,
    });

    return {
      imageId: result.imageId,
      status: "deleted",
    };
  }

  // ============================================
  // 10. KIỂM TRA QUYỀN TRUY CẬP ẢNH CHAT
  // ============================================

  async function getImageAccess({
    imageId,
    userId,
  }) {
    ensureConnected();

    const id = normalizeId(imageId);
    const viewerId = normalizeId(userId);

    if (!id) {
      throw invalidInput(
        "imageId",
        "ID ảnh không hợp lệ."
      );
    }

    if (!viewerId) {
      throw new Error(
        "Invalid authenticated user ID"
      );
    }

    // Không tiết lộ sự tồn tại của ảnh riêng tư
    // cho người không có quyền.
    function accessDenied() {
      return new AppError(
        404,
        "NOT_FOUND",
        "Không tìm thấy ảnh."
      );
    }

    const upload = await UploadModel.findById(id)
      .lean()
      .exec();

    if (
      !upload ||
      upload.purpose !== "chat" ||
      upload.status === "deleted"
    ) {
      throw accessDenied();
    }

    if (upload.status === "pending") {
      // Ảnh chưa gắn vào tin nhắn:
      // chỉ người đã upload được xem.
      if (
        normalizeId(upload.uploadedBy) !== viewerId
      ) {
        throw accessDenied();
      }

    } else if (upload.status === "attached") {
      // Ảnh đã gắn vào tin nhắn:
      // phải kiểm tra thành viên cuộc trò chuyện.
      if (typeof canAccessChatImage !== "function") {
        throw new Error(
          "Chat image access service is not configured"
        );
      }

      const allowed = await canAccessChatImage({
        imageId: id,
        userId: viewerId,
      });

      if (allowed !== true) {
        throw accessDenied();
      }

    } else {
      throw accessDenied();
    }

    // Chỉ tạo URL sau khi xác nhận quyền truy cập.
    const access =
      await cloudinaryService.createChatImageAccess({
        publicId: upload.publicId,
        format: upload.format,
      });

    return {
      url: access.url,
      expiresAt: access.expiresAt,
    };
  }

  // ============================================
  // 11. PUBLIC SERVICE INTERFACE
  // ============================================

  return {
    createPendingUpload,
    validateUploads,
    attachUploads,
    cleanupUnusedUpload,
    deletePendingImage,
    getImageAccess,
  };
}

// ============================================
// 12. KHỞI TẠO SERVICE KHI TÍCH HỢP
// ============================================

let configuredService = null;

export function configureUploadService(dependencies) {
  configuredService = createUploadService(
    dependencies
  );

  return configuredService;
}

function getConfiguredService() {
  if (!configuredService) {
    throw new Error(
      "Upload service is not configured"
    );
  }

  return configuredService;
}

// ============================================
// 13. NAMED EXPORTS THEO HỢP ĐỒNG
// ============================================

export async function validateUploads(options) {
  return getConfiguredService()
    .validateUploads(options);
}

export async function attachUploads(options) {
  return getConfiguredService()
    .attachUploads(options);
}

export async function createPendingUpload(options) {
  return getConfiguredService()
    .createPendingUpload(options);
}

export async function cleanupUnusedUpload(options) {
  return getConfiguredService()
    .cleanupUnusedUpload(options);
}

export async function deletePendingImage(options) {
  return getConfiguredService()
    .deletePendingImage(options);
}

export async function getImageAccess(options) {
  return getConfiguredService()
    .getImageAccess(options);
}