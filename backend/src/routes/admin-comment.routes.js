import { Router } from "express";

import {
  requireAuth,
  requireAdmin,
} from "../middleware/auth.middleware.js";

import {
  createAdminCommentController,
} from "../controllers/admin-comment.controller.js";

export function createAdminCommentRouter({
  authenticate = requireAuth,
  authorize = requireAdmin,
  readService,
  mutationService,
} = {}) {
  const router = Router();

  const controller = createAdminCommentController({
    readService,
    mutationService,
  });

  router.use((req, res, next) => {
    res.set("Cache-Control", "private, no-store");
    next();
  });

  router.use(authenticate);
  router.use(authorize);

  router.get("/", controller.list);

  router.delete("/:id", controller.remove);

  return router;
}