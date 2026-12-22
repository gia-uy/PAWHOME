import { Router } from "express";
import { requireAdmin, requireAuth } from "../middleware/auth.middleware.js";
import { createAdminReportController } from "../controllers/admin-report.controller.js";

export function createAdminReportRouter(service) {
  const router = Router();
  const controller = createAdminReportController(service);
  router.use(requireAuth, requireAdmin);
  router.get("/", controller.list);
  router.get("/:id", controller.detail);
  router.patch("/:id", controller.resolve);
  router.delete("/:id", controller.remove);
  return router;
}
