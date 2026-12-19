import mongoose from "mongoose";
import { revalidatePosts } from "./post-revalidation.service.js";
import Post from "../models/Post.js";

import {
  validateCreatePost,
  validateUpdatePost,
} from "../validators/post.validator.js";

import {
  buildPublicPostFilter,
  publicVisibilityFilter,
  publicPostSort,
  publicPostJoinStages,
  toPublicPostDto,
} from "./post-read.helpers.js";

export function createPublicPostService({
  PostModel = Post,
} = {}) {

  // Kiểm tra trạng thái kết nối MongoDB
  function ensureConnected() {
    if (PostModel.db.readyState !== 1) {
      throw new Error("MongoDB connection is not ready");
    }
  }

  // Lấy danh sách bài đăng công khai
  async function listPublicPosts(query) {
    ensureConnected();

    const {
      page = 1,
      limit = 12,
      sort = "newest",
    } = query;

    const filter = buildPublicPostFilter(query);

    const total = await PostModel
      .countDocuments(filter)
      .exec();

    const totalPages = Math.ceil(total / limit);

    // Trang yêu cầu vượt quá số trang hiện có
    if (page > totalPages) {
      return {
        items: [],
        page,
        limit,
        total,
        totalPages,
      };
    }

    const rows = await PostModel.aggregate([
      { $match: filter },
      { $sort: publicPostSort(sort) },
      { $skip: (page - 1) * limit },
      { $limit: limit },

      ...publicPostJoinStages(),
    ]).exec();

    return {
      items: rows.map(toPublicPostDto),
      page,
      limit,
      total,
      totalPages,
    };
  }

  // Lấy chi tiết bài đăng công khai
  async function getPublicPostById(id) {
    ensureConnected();

    const rows = await PostModel.aggregate([
      {
        $match: {
          ...publicVisibilityFilter(),
          _id: new mongoose.Types.ObjectId(id),
        },
      },
      { $limit: 1 },

      ...publicPostJoinStages(),
    ]).exec();

    return rows.length
      ? toPublicPostDto(rows[0])
      : null;
  }

  return {
    listPublicPosts,
    getPublicPostById,
  };
}

export const {
  listPublicPosts,
  getPublicPostById,
} = createPublicPostService();
export function createOwnerPostService({
    PostModel = Post,
} = {}) {

    function ensureConnected() {
        if (PostModel.db.readyState !== 1) {
            throw new Error(
                "MongoDB connection is not ready"
            );
        }
    }

    function toObjectId(id) {
        if (
            typeof id !== "string" ||
            !/^[0-9a-fA-F]{24}$/.test(id)
        ) {
            throw new TypeError("Invalid ObjectId");
        }

        return new mongoose.Types.ObjectId(id);
    }

    // Chỉ lấy bài chưa bị xóa của chính người dùng.
    function ownerFilter(authorId) {
        return {
            authorId: toObjectId(authorId),
            deletedAt: null,
        };
    }

    // DTO dành riêng cho chủ bài.
    function toOwnerPostDto(row) {
        return {
            ...toPublicPostDto(row),
            isHidden: row.isHidden === true,
            deletedAt: null,
        };
    }

    // GET /api/posts/mine
    async function listOwnerPosts(authorId, query) {
        ensureConnected();

        const {
            page = 1,
            limit = 12,
            status = "all",
        } = query;

        const filter = ownerFilter(authorId);

        if (status !== "all") {
            filter.status = status;
        }

        const total = await PostModel
            .countDocuments(filter)
            .exec();

        const totalPages = Math.ceil(total / limit);

        if (page > totalPages) {
            return {
                items: [],
                page,
                limit,
                total,
                totalPages,
            };
        }

        const rows = await PostModel.aggregate([
            { $match: filter },
            { $sort: publicPostSort("newest") },
            { $skip: (page - 1) * limit },
            { $limit: limit },

            ...publicPostJoinStages(),
        ]).exec();

        return {
            items: rows.map(toOwnerPostDto),
            page,
            limit,
            total,
            totalPages,
        };
    }

    // GET /api/posts/mine/:id
    async function getOwnerPostById(authorId, id) {
        ensureConnected();

        const rows = await PostModel.aggregate([
            {
                $match: {
                    ...ownerFilter(authorId),
                    _id: toObjectId(id),
                },
            },
            { $limit: 1 },

            ...publicPostJoinStages(),
        ]).exec();

        return rows.length
            ? toOwnerPostDto(rows[0])
            : null;
    }

    return {
        listOwnerPosts,
        getOwnerPostById,
    };
}

export const {
    listOwnerPosts,
    getOwnerPostById,
} = createOwnerPostService();
export function createPostMutationService({
  PostModel = Post,
  AppError,
  revalidate = revalidatePosts,
  uploadService,
  runTransaction = (work) => PostModel.db.transaction(work),
} = {}) {

    if (typeof AppError !== "function") {
        throw new TypeError("AppError is required.");
    }

    function ensureConnected() {
        if (PostModel.db.readyState !== 1) {
            throw new Error(
                "MongoDB connection is not ready"
            );
        }
    }

    function toObjectId(id, field) {
        if (
            typeof id !== "string" ||
            !/^[0-9a-fA-F]{24}$/.test(id)
        ) {
            throw new AppError(
                400,
                "VALIDATION_ERROR",
                "ID không hợp lệ.",
                [{
                    field,
                    message: "ID không hợp lệ.",
                }]
            );
        }

        return new mongoose.Types.ObjectId(id);
    }

    async function revalidateAfterCommit() {
        try {
            await revalidate();
        } catch {
            console.warn(
                "[posts] Post revalidation failed."
            );
        }
    }

    // DELETE /api/posts/:id
    async function deletePost(authorId, postId) {
        ensureConnected();

        const ownerId = toObjectId(
            authorId,
            "authorId"
        );

        const id = toObjectId(postId, "id");

        const deletedPost =
            await PostModel.findOneAndUpdate(
                {
                    _id: id,
                    authorId: ownerId,
                    deletedAt: null,
                },
                {
                    $set: {
                        deletedAt: new Date(),
                    },
                },
                {
                    new: true,
                    runValidators: true,
                }
            ).exec();

        if (!deletedPost) {
            const exists = await PostModel.exists({
                _id: id,
                deletedAt: null,
            }).exec();

            if (exists) {
                throw new AppError(
                    403,
                    "FORBIDDEN",
                    "Bạn không có quyền xóa bài đăng này."
                );
            }

            throw new AppError(
                404,
                "NOT_FOUND",
                "Không tìm thấy bài đăng."
            );
        }

        await revalidateAfterCommit();

        return {
            postId: String(deletedPost._id),
            deleted: true,
        };
    }

    // PATCH /api/posts/:id
async function updatePost(authorId, postId, body) {
  ensureConnected();

  const ownerId = toObjectId(authorId, "authorId");
  const id = toObjectId(postId, "id");

  const { dto, removedIds } = await runTransaction(
    async (session) => {
      // Tìm bài đăng chưa bị xóa
      const post = await PostModel.findOne({
        _id: id,
        deletedAt: null,
      })
        .session(session)
        .exec();

      if (!post) {
        throw new AppError(
          404,
          "NOT_FOUND",
          "Không tìm thấy bài đăng."
        );
      }

      // Chỉ chủ sở hữu được chỉnh sửa
      if (String(post.authorId) !== String(ownerId)) {
        throw new AppError(
          403,
          "FORBIDDEN",
          "Bạn không có quyền chỉnh sửa bài đăng này."
        );
      }

      // Kiểm tra dữ liệu sau khi chỉnh sửa
      const result = validateUpdatePost(body, post);

      if (!result.valid) {
        throw new AppError(
          400,
          "VALIDATION_ERROR",
          "Dữ liệu không hợp lệ.",
          result.errors
        );
      }

      const data = result.data;

      let uploadOptions = null;
      let removedIds = [];

      // Chỉ xử lý ảnh khi người dùng chỉnh sửa imageIds
      if (Object.hasOwn(data, "imageIds")) {
        if (
          typeof uploadService?.validateUploads !== "function" ||
          typeof uploadService?.attachUploads !== "function" ||
          typeof uploadService?.cleanupUnusedUpload !== "function"
        ) {
          throw new Error("Upload service is not ready");
        }

        const oldIds = post.imageIds.map((imageId) =>
          String(imageId)
        );

        const newIds = data.imageIds;

        // Những ảnh cũ vẫn được giữ lại
        const retainedIds = oldIds.filter((imageId) =>
          newIds.includes(imageId)
        );

        // Những ảnh bị loại khỏi bài đăng
        removedIds = oldIds.filter(
          (imageId) => !newIds.includes(imageId)
        );

        uploadOptions = {
          imageIds: newIds,
          userId: ownerId.toHexString(),
          purpose: "post",
          retainedIds,
          session,
        };

        await uploadService.validateUploads(uploadOptions);
      }

      // Chỉ cập nhật các trường được validator cho phép
      post.set(data);

      await post.save({ session });

      if (uploadOptions) {
        await uploadService.attachUploads(uploadOptions);
      }

      const dto = await getMutationOwnerDto(
        ownerId,
        post._id,
        session
      );

      return {
        dto,
        removedIds,
      };
    }
  );

  // Revalidation sau khi transaction thành công
  await revalidateAfterCommit();

  // Dọn ảnh cũ sau khi lưu thành công
  for (const imageId of removedIds) {
    try {
      await uploadService.cleanupUnusedUpload({
        imageId,
        userId: ownerId.toHexString(),
      });
    } catch {
      console.warn("[posts] Unused upload cleanup failed.");
    }
  }

  return dto;
}

    return {
  createPost,
  updatePost,
  deletePost,
};
    // Lấy DTO bài đăng dành cho chủ sở hữu
async function getMutationOwnerDto(ownerId, postId, session) {
  const rows = await PostModel.aggregate([
    {
      $match: {
        _id: postId,
        authorId: ownerId,
        deletedAt: null,
      },
    },
    { $limit: 1 },

    ...publicPostJoinStages(),
  ])
    .session(session)
    .exec();

  if (!rows.length) {
    throw new Error("Cannot load saved post");
  }

  return {
    ...toPublicPostDto(rows[0]),
    isHidden: rows[0].isHidden === true,
    deletedAt: null,
  };
}

// POST /api/posts
async function createPost(authorId, body) {
  ensureConnected();

  const ownerId = toObjectId(authorId, "authorId");

  // Kiểm tra dữ liệu đầu vào
  const result = validateCreatePost(body);

  if (!result.valid) {
    throw new AppError(
      400,
      "VALIDATION_ERROR",
      "Dữ liệu không hợp lệ.",
      result.errors
    );
  }

  // Upload Service sẽ được tích hợp ở TV1-07
  if (
    typeof uploadService?.validateUploads !== "function" ||
    typeof uploadService?.attachUploads !== "function"
  ) {
    throw new Error("Upload service is not ready");
  }

  const data = result.data;

  // Lưu bài đăng và xác nhận ảnh trong transaction
  const postDto = await runTransaction(async (session) => {
    const uploadOptions = {
      imageIds: data.imageIds,
      userId: ownerId.toHexString(),
      purpose: "post",
      retainedIds: [],
      session,
    };

    // Kiểm tra toàn bộ ảnh trước khi lưu
    await uploadService.validateUploads(uploadOptions);

    const post = new PostModel({
      ...data,
      authorId: ownerId,
      status: "active",
      isHidden: false,
      deletedAt: null,
    });

    await post.save({ session });

    // Xác nhận ảnh thuộc bài đăng
    await uploadService.attachUploads(uploadOptions);

    return getMutationOwnerDto(
      ownerId,
      post._id,
      session
    );
  });

  // Chỉ revalidation sau khi transaction thành công
  await revalidateAfterCommit();

  return postDto;
}
}