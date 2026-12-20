import { Router } from "express";
import { completePasswordReset, forgotPassword, login, logout, refresh, register, resend, verify } from "../controllers/auth.controller.js";
import { rateLimitPasswordResetRequest, rateLimitVerificationResend } from "../middleware/auth-rate-limit.middleware.js";

const router = Router();
router.post("/register", register);
router.post("/verify-email", verify);
router.post("/resend-verification", rateLimitVerificationResend, resend);
router.post("/login", login);
router.post("/refresh", refresh);
router.post("/logout", logout);
router.post("/forgot-password", rateLimitPasswordResetRequest, forgotPassword);
router.post("/reset-password", completePasswordReset);

export default router;
