import { Router } from "express";

import {
  createUploadController,
} from "../controllers/upload.controller.js";

import {
  createUploadImageMiddleware,
} from "../middleware/upload.middleware.js";

export function createUploadRouter({
  requireAuth,
  AppError,
  success,
  uploadService,
} = {}) {

  if (typeof requireAuth !== "function") {
    throw new TypeError("Auth middleware is required");
  }

  const router = Router();

  const controller = createUploadController({
    AppError,
    success,
    uploadService,
  });

  const uploadMiddleware =
    createUploadImageMiddleware({
      AppError,
    });

  // Không lưu cache chung dữ liệu upload
  // và URL truy cập ảnh riêng tư.
  router.use((req, res, next) => {
    res.set(
      "Cache-Control",
      "private, no-store"
    );

    return next();
  });

  // Tất cả Upload API đều yêu cầu đăng nhập.
  router.use(requireAuth);

  // POST /api/uploads/image
  router.post(
    "/image",
    uploadMiddleware,
    controller.uploadImage
  );

  // GET /api/uploads/:id/access
  router.get(
    "/:id/access",
    controller.getUploadAccess
  );

  // DELETE /api/uploads/:id
  router.delete(
    "/:id",
    controller.deleteImage
  );

  return router;
}