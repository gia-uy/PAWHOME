import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { User } from "../models/user.model.js";
import { EmailVerificationToken } from "../models/email-verification-token.model.js";
import { PasswordResetToken } from "../models/password-reset-token.model.js";
import { RefreshToken } from "../models/refresh-token.model.js";
import { AppError } from "../utils/appError.js";
import { validateRegister, validateResendVerification, validateResetPassword, validateVerificationToken } from "../validators/auth.validator.js";
import { assertEmailConfigured, sendPasswordResetEmail, sendVerificationEmail } from "./email.service.js";

export async function registerAccount(input) {
  const { name, email, password } = validateRegister(input);
  assertEmailConfigured();
  const passwordHash = await bcrypt.hash(password, 12);
  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  let userId;

  try {
    await Promise.all([User.init(), EmailVerificationToken.init()]);
    await mongoose.connection.transaction(async (session) => {
      const user = new User({ name, email, passwordHash });
      await user.save({ session });
      const verification = new EmailVerificationToken({ userId: user._id, tokenHash, expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) });
      await verification.save({ session });
      userId = user._id.toString();
    });
  } catch (error) {
    if (error?.code === 11000 && error.keyPattern?.email) throw new AppError(409, "EMAIL_ALREADY_EXISTS", "Email này đã được đăng ký.", [{ field: "email", message: "Email này đã được đăng ký." }]);
    throw error;
  }

  try {
    await sendVerificationEmail({ name, email, token });
  } catch {
    throw new AppError(503, "SERVICE_UNAVAILABLE", "Tài khoản đã được tạo nhưng chưa gửi được email xác minh. Vui lòng yêu cầu gửi lại liên kết sau.");
  }
  return { userId, isEmailVerified: false };
}

export async function verifyEmail(input) {
  const token = validateVerificationToken(input);
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const now = new Date();
  const confirmed = await mongoose.connection.transaction(async (session) => {
    const verification = await EmailVerificationToken.findOneAndUpdate(
      { tokenHash, usedAt: null, expiresAt: { $gt: now } },
      { $set: { usedAt: now } }, { returnDocument: "after", session },
    );
    if (!verification) return false;
    const user = await User.findOneAndUpdate(
      { _id: verification.userId, isEmailVerified: false, isLocked: false, deletedAt: null },
      { $set: { isEmailVerified: true, emailVerifiedAt: now } }, { returnDocument: "after", session },
    );
    if (!user) throw new AppError(400, "INVALID_TOKEN", "Liên kết không hợp lệ hoặc đã được sử dụng.");
    return true;
  });
  if (!confirmed) {
    const old = await EmailVerificationToken.findOne({ tokenHash }).select("+tokenHash");
    if (old && old.usedAt === null && old.expiresAt <= now) {
      throw new AppError(400, "TOKEN_EXPIRED", "Liên kết xác minh đã hết hạn. Bạn có thể yêu cầu liên kết mới.");
    }
    throw new AppError(400, "INVALID_TOKEN", "Liên kết không hợp lệ hoặc đã được sử dụng.");
  }
  return { isEmailVerified: true };
}

export async function resendVerification(input) {
  const email = validateResendVerification(input);
  assertEmailConfigured();
  const user = await User.findOne({ email, isEmailVerified: false, isLocked: false, deletedAt: null });
  if (!user) return null;

  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const issued = await mongoose.connection.transaction(async (session) => {
    // Update the same user document so concurrent resend transactions conflict.
    const current = await User.findOneAndUpdate(
      { _id: user._id, isEmailVerified: false, isLocked: false, deletedAt: null },
      { $set: { updatedAt: new Date() } }, { returnDocument: "after", session },
    );
    if (!current) return false;
    const latest = await EmailVerificationToken.findOne({ userId: user._id }).sort({ createdAt: -1 }).session(session);
    if (latest && Date.now() - latest.createdAt.getTime() < 60_000) return false;
    const now = new Date();
    await EmailVerificationToken.updateMany({ userId: user._id, usedAt: null }, { $set: { usedAt: now } }, { session });
    await new EmailVerificationToken({ userId: user._id, tokenHash, expiresAt: new Date(now.getTime() + 24 * 60 * 60 * 1000) }).save({ session });
    return true;
  });
  if (issued) {
    try { await sendVerificationEmail({ name: user.name, email, token }); }
    catch { console.error("Verification email delivery failed."); }
  }
  return null;
}

export async function requestPasswordReset(input) {
  const email = validateResendVerification(input);
  assertEmailConfigured();
  const user = await User.findOne({ email, isEmailVerified: true, isLocked: false, deletedAt: null });
  if (!user) return null;
  await PasswordResetToken.init();
  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const issued = await mongoose.connection.transaction(async (session) => {
    const current = await User.findOneAndUpdate(
      { _id: user._id, isEmailVerified: true, isLocked: false, deletedAt: null },
      { $set: { updatedAt: new Date() } }, { returnDocument: "after", session },
    );
    if (!current) return false;
    const latest = await PasswordResetToken.findOne({ userId: user._id }).sort({ createdAt: -1 }).session(session);
    if (latest && Date.now() - latest.createdAt.getTime() < 60_000) return false;
    const now = new Date();
    await PasswordResetToken.updateMany({ userId: user._id, usedAt: null }, { $set: { usedAt: now } }, { session });
    await new PasswordResetToken({ userId: user._id, tokenHash, expiresAt: new Date(now.getTime() + 15 * 60_000) }).save({ session });
    return true;
  });
  if (issued) {
    try { await sendPasswordResetEmail({ name: user.name, email, token }); }
    catch { console.error("Password reset email delivery failed."); }
  }
  return null;
}

export async function resetPassword(input) {
  const { token, password } = validateResetPassword(input);
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const passwordHash = await bcrypt.hash(password, 12);
  const now = new Date();
  const reset = await mongoose.connection.transaction(async (session) => {
    const record = await PasswordResetToken.findOneAndUpdate(
      { tokenHash, usedAt: null, expiresAt: { $gt: now } },
      { $set: { usedAt: now } }, { returnDocument: "after", session },
    );
    if (!record) return false;
    const user = await User.findOneAndUpdate(
      { _id: record.userId, isEmailVerified: true, isLocked: false, deletedAt: null },
      { $set: { passwordHash } }, { returnDocument: "after", session },
    );
    if (!user) throw new AppError(400, "INVALID_TOKEN", "Liên kết không hợp lệ hoặc đã được sử dụng.");
    await RefreshToken.updateMany({ userId: user._id, revokedAt: null }, { $set: { revokedAt: now } }, { session });
    await PasswordResetToken.updateMany({ userId: user._id, usedAt: null }, { $set: { usedAt: now } }, { session });
    return true;
  });
  if (!reset) {
    const old = await PasswordResetToken.findOne({ tokenHash }).select("+tokenHash");
    if (old && old.usedAt === null && old.expiresAt <= now) throw new AppError(400, "TOKEN_EXPIRED", "Liên kết đặt lại mật khẩu đã hết hạn.");
    throw new AppError(400, "INVALID_TOKEN", "Liên kết không hợp lệ hoặc đã được sử dụng.");
  }
  return null;
}
