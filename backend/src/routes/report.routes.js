import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import { createReportController } from "../controllers/report.controller.js";

export function createReportRouter(service) {
  const router = Router();
  const controller = createReportController(service);
  router.use(requireAuth);
  router.post("/", controller.create);
  router.get("/mine", controller.mine);
  return router;
}
