import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { User } from "../models/user.model.js";
import { RefreshToken } from "../models/refresh-token.model.js";
import { AppError } from "../utils/appError.js";
import { validateChangePassword } from "../validators/auth.validator.js";
import { userDto } from "./session.service.js";
import { validateProfilePatch } from "../validators/profile.validator.js";

export async function getCurrentUser(userId) {
  const user = await User.findById(userId);
  if (!user || user.deletedAt) throw new AppError(401, "INVALID_TOKEN", "Phiên truy cập không còn hợp lệ.");
  return userDto(user);
}

export async function updateCurrentUser(userId, input) {
  const patch = validateProfilePatch(input);
  const user = await User.findOneAndUpdate({ _id: userId, deletedAt: null, isLocked: false, isEmailVerified: true }, { $set: patch }, { returnDocument: "after", runValidators: true });
  if (!user) throw new AppError(401, "INVALID_TOKEN", "Phiên truy cập không còn hợp lệ.");
  return userDto(user);
}

export async function changePassword(userId, input) {
  const { currentPassword, newPassword } = validateChangePassword(input);
  const user = await User.findById(userId).select("+passwordHash");
  if (!user || user.deletedAt || user.isLocked || !user.isEmailVerified) throw new AppError(401, "INVALID_TOKEN", "Phiên truy cập không còn hợp lệ.");
  if (!await bcrypt.compare(currentPassword, user.passwordHash)) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Mật khẩu hiện tại không đúng.", [{ field: "currentPassword", message: "Mật khẩu hiện tại không đúng." }]);
  }
  const passwordHash = await bcrypt.hash(newPassword, 12);
  const changed = await mongoose.connection.transaction(async (session) => {
    const updated = await User.findOneAndUpdate(
      { _id: userId, passwordHash: user.passwordHash, isLocked: false, isEmailVerified: true, deletedAt: null },
      { $set: { passwordHash } }, { returnDocument: "after", session },
    );
    if (!updated) return false;
    await RefreshToken.updateMany({ userId, revokedAt: null }, { $set: { revokedAt: new Date() } }, { session });
    return true;
  });
  if (!changed) throw new AppError(401, "INVALID_TOKEN", "Tài khoản đã thay đổi. Vui lòng đăng nhập lại.");
  return null;
}
