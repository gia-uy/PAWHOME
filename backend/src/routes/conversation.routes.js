import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import { createConversationController } from "../controllers/conversation.controller.js";

export function createConversationRouter(service) {
  const router = Router();
  const controller = createConversationController(service);
  router.use(requireAuth);
  router.post("/", controller.open);
  router.get("/", controller.list);
  router.get("/unread-count", controller.unread);
  router.get("/:id", controller.detail);
  router.get("/:id/messages", controller.history);
  router.post("/:id/messages", controller.send);
  router.patch("/:id/read", controller.read);
  return router;
}
