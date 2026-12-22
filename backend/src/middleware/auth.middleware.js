import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { User } from "../models/user.model.js";
import { RefreshToken } from "../models/refresh-token.model.js";
import { AppError } from "../utils/appError.js";
import { getAccessSecret } from "../services/session.service.js";

export async function authenticateAccessToken(authorization) {
    if (!authorization || !/^Bearer [^\s]+$/.test(authorization)) throw new AppError(401, "UNAUTHORIZED", "Vui lòng đăng nhập.");
    const accessSecret = getAccessSecret();
    let payload;
    try { payload = jwt.verify(authorization.slice(7), accessSecret); }
    catch (error) {
      if (error instanceof jwt.TokenExpiredError) throw new AppError(401, "TOKEN_EXPIRED", "Phiên truy cập đã hết hạn.");
      throw new AppError(401, "INVALID_TOKEN", "Phiên truy cập không hợp lệ.");
    }
    if (typeof payload !== "object" || !mongoose.isValidObjectId(payload.sub) ||
      !mongoose.isValidObjectId(payload.sid) || !["user", "admin"].includes(payload.role)) {
      throw new AppError(401, "INVALID_TOKEN", "Phiên truy cập không hợp lệ.");
    }
    const [session, user] = await Promise.all([
      RefreshToken.findOne({ _id: payload.sid, userId: payload.sub, revokedAt: null, expiresAt: { $gt: new Date() } }),
      User.findById(payload.sub),
    ]);
    if (!session || !user || user.deletedAt || user.role !== payload.role) throw new AppError(401, "INVALID_TOKEN", "Phiên truy cập không còn hợp lệ.");
    if (user.isLocked) throw new AppError(403, "ACCOUNT_LOCKED", "Tài khoản đã bị khóa.");
    if (!user.isEmailVerified) throw new AppError(403, "EMAIL_NOT_VERIFIED", "Tài khoản chưa xác minh email.");
    return { id: user._id.toString(), role: user.role, expiresAt: payload.exp * 1000 };
}

export async function requireAuth(req, res, next) {
  try {
    const user = await authenticateAccessToken(req.get("authorization"));
    req.user = { id: user.id, role: user.role };
    next();
  } catch (error) { next(error); }
}

export function requireAdmin(req, res, next) {
  if (!req.user) return next(new AppError(401, "UNAUTHORIZED", "Vui lòng đăng nhập."));
  if (req.user.role !== "admin") return next(new AppError(403, "FORBIDDEN", "Bạn không có quyền truy cập."));
  next();
}
