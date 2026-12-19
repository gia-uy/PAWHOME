import {
  validateUploadImage,
} from "../validators/upload.validator.js";

import {
  createPendingUpload,
  getImageAccess,
  deletePendingImage,
} from "../services/upload.service.js";

export function createUploadController({
  AppError,
  success,

  uploadService = {
    createPendingUpload,
    getImageAccess,
    deletePendingImage,
  },
} = {}) {

  if (typeof AppError !== "function") {
    throw new TypeError("AppError is required");
  }

  if (typeof success !== "function") {
    throw new TypeError("Success helper is required");
  }

  // Lấy ID từ Auth Middleware.
  // Không sử dụng userId do client truyền lên.
  function getAuthenticatedUserId(req) {
    if (
      typeof req.user?.id !== "string" ||
      !req.user.id
    ) {
      throw new AppError(
        401,
        "UNAUTHORIZED",
        "Vui lòng đăng nhập để tiếp tục."
      );
    }

    return req.user.id;
  }

  // ============================================
  // 1. POST /api/uploads/image
  // ============================================

  async function uploadImage(req, res, next) {
    try {
      const userId = getAuthenticatedUserId(req);

      const result = validateUploadImage({
        body: req.body,
        file: req.file,
      });

      if (!result.valid) {
        throw new AppError(
          result.status ?? 400,
          result.code ?? "VALIDATION_ERROR",
          "Dữ liệu upload không hợp lệ.",
          result.errors
        );
      }

      const {
        purpose,
        buffer,
      } = result.data;

      const data =
        await uploadService.createPendingUpload({
          userId,
          purpose,
          buffer,
        });

      return success(
        res,
        data,
        "Tải ảnh lên thành công.",
        201
      );

    } catch (error) {
      return next(error);
    }
  }

  // ============================================
  // 2. GET /api/uploads/:id/access
  // ============================================

  async function getUploadAccess(req, res, next) {
    try {
      const userId = getAuthenticatedUserId(req);

      const data = await uploadService.getImageAccess({
        imageId: req.params.id,
        userId,
      });

      return success(
        res,
        data,
        "Cấp quyền truy cập ảnh thành công.",
        200
      );

    } catch (error) {
      return next(error);
    }
  }

  // ============================================
  // 3. DELETE /api/uploads/:id
  // ============================================

  async function deleteImage(req, res, next) {
    try {
      const userId = getAuthenticatedUserId(req);

      const data =
        await uploadService.deletePendingImage({
          imageId: req.params.id,
          userId,
        });

      return success(
        res,
        data,
        "Xóa ảnh thành công.",
        200
      );

    } catch (error) {
      return next(error);
    }
  }

  return {
    uploadImage,
    getUploadAccess,
    deleteImage,
  };
}