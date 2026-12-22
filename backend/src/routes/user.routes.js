import { Router } from "express";
import { me, updateMe, updatePassword } from "../controllers/user.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const router = Router();
router.get("/me", requireAuth, me);
router.patch("/me", requireAuth, updateMe);
router.patch("/me/password", requireAuth, updatePassword);
export default router;
