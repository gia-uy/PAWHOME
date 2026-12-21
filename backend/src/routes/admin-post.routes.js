import { Router } from "express";

import {
  requireAuth,
  requireAdmin,
} from "../middleware/auth.middleware.js";

import {
  createAdminPostController,
} from "../controllers/admin-post.controller.js";

export function createAdminPostRouter({
  authenticate = requireAuth,
  authorize = requireAdmin,
  service,
} = {}) {
  const router = Router();

  const controller = createAdminPostController({
    service,
  });

  router.use((req, res, next) => {
    res.set("Cache-Control", "private, no-store");
    next();
  });

  // Bắt buộc xác thực trước, phân quyền Admin sau.
  router.use(authenticate);
  router.use(authorize);

  router.get("/", controller.list);

  router.patch(
    "/:id/visibility",
    controller.updateVisibility
  );

  router.delete("/:id", controller.remove);

  return router;
}