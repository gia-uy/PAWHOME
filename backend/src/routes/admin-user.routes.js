import { Router } from "express";
import { deleteUser, listUsers, lockUser } from "../controllers/admin-user.controller.js";
import { requireAuth, requireAdmin } from "../middleware/auth.middleware.js";

const router = Router();
router.use(requireAuth, requireAdmin);
router.get("/", listUsers);
router.patch("/:id/lock", lockUser);
router.delete("/:id", deleteUser);
export default router;
