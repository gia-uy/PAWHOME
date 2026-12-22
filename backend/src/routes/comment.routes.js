
/**
 * PawHome - Comment Router
 * Contract v1.4, TV1-08 (Uy).
 * Mount this router under /api.
 */

import { Router } from "express";

import {
  createCommentController,
} from "../controllers/comment.controller.js";

import {
  createPublicCommentService,
  createCommentMutationService,
} from "../services/comment.service.js";

export function createCommentRouter({
  requireAuth,
  AppError,
  success,
  publicService,
  mutationService,
} = {}) {
  if (typeof requireAuth !== "function") {
    throw new TypeError(
      "requireAuth middleware is required.",
    );
  }

  const controller = createCommentController({
    AppError,
    success,

    publicService:
      publicService ??
      createPublicCommentService({ AppError }),

    mutationService:
      mutationService ??
      createCommentMutationService({ AppError }),
  });

  const router = Router();

  function publicNoStore(req, res, next) {
    res.set("Cache-Control", "no-store");
    next();
  }

  function privateNoStore(req, res, next) {
    res.set("Cache-Control", "private, no-store");
    next();
  }

  // Public routes
  router.get(
    "/posts/:id/comments",
    publicNoStore,
    controller.listRoots,
  );

  router.get(
    "/comments/:id/replies",
    publicNoStore,
    controller.listReplies,
  );

  // Authenticated routes
  router.post(
    "/posts/:id/comments",
    privateNoStore,
    requireAuth,
    controller.create,
  );

  router.patch(
    "/comments/:id",
    privateNoStore,
    requireAuth,
    controller.update,
  );

  router.delete(
    "/comments/:id",
    privateNoStore,
    requireAuth,
    controller.remove,
  );

  return router;
}
