/**
 * PawHome - SavedPost Router
 * Contract v1.4, TV1-09 (Uy).
 * Mount under /api/saved-posts.
 */

import { Router } from "express";

import {
  createSavedPostController,
} from "../controllers/saved-post.controller.js";

import {
  createSavedPostService,
} from "../services/saved-post.service.js";

export function createSavedPostRouter({
  requireAuth,
  AppError,
  success,
  savedPostService,
} = {}) {
  if (typeof requireAuth !== "function") {
    throw new TypeError("requireAuth middleware is required.");
  }

  const controller = createSavedPostController({
    AppError,
    success,
    savedPostService:
      savedPostService ?? createSavedPostService({ AppError }),
  });

  const router = Router();

  // All saved-list data belongs to the authenticated account.
  router.use((req, res, next) => {
    res.set("Cache-Control", "private, no-store");
    return next();
  });

  router.use(requireAuth);

  router.get("/", controller.list);
  router.get("/:postId", controller.getStatus);
  router.post("/:postId", controller.save);
  router.delete("/:postId", controller.remove);

  return router;
}
