import { createHash, randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { User } from "../models/user.model.js";
import { RefreshToken } from "../models/refresh-token.model.js";
import { AppError } from "../utils/appError.js";
import { validateLogin } from "../validators/auth.validator.js";

const sevenDays = 7 * 24 * 60 * 60 * 1000;
const hash = (value) => createHash("sha256").update(value).digest("hex");

function secrets() {
  if (!process.env.JWT_ACCESS_SECRET || !process.env.JWT_REFRESH_SECRET) throw new Error("JWT secrets chưa được cấu hình.");
  return { access: process.env.JWT_ACCESS_SECRET, refresh: process.env.JWT_REFRESH_SECRET };
}

export function userDto(user, avatarUrl = null) {
  return { _id: user._id.toString(), name: user.name, email: user.email,
    avatarId: user.avatarId?.toString() ?? null, avatarUrl, phone: user.phone ?? null,
    bio: user.bio ?? null, city: user.city ?? null, area: user.area ?? null,
    role: user.role, isEmailVerified: user.isEmailVerified };
}

export function getAccessSecret() {
  if (!process.env.JWT_ACCESS_SECRET) throw new Error("JWT access secret chưa được cấu hình.");
  return process.env.JWT_ACCESS_SECRET;
}

function assertActiveUser(user) {
  if (!user || user.deletedAt) throw new AppError(401, "INVALID_TOKEN", "Phiên đăng nhập không còn hợp lệ.");
  if (user.isLocked) throw new AppError(403, "ACCOUNT_LOCKED", "Tài khoản đã bị khóa.");
  if (!user.isEmailVerified) throw new AppError(403, "EMAIL_NOT_VERIFIED", "Tài khoản chưa xác minh email.");
}

async function issueSession(user, session = null) {
  const { access, refresh } = secrets();
  const sid = new mongoose.Types.ObjectId();
  const refreshToken = jwt.sign({ sub: user._id.toString(), sid: sid.toString(), jti: randomUUID() }, refresh, { expiresIn: "7d" });
  await new RefreshToken({ _id: sid, userId: user._id, tokenHash: hash(refreshToken), expiresAt: new Date(Date.now() + sevenDays) }).save(session ? { session } : undefined);
  const accessToken = jwt.sign({ sub: user._id.toString(), role: user.role, sid: sid.toString() }, access, { expiresIn: "15m" });
  return { data: { accessToken, user: userDto(user) }, refreshToken };
}

export async function loginAccount(input) {
  const { email, password } = validateLogin(input);
  secrets();
  const user = await User.findOne({ email }).select("+passwordHash");
  // Run bcrypt for unknown accounts too, so an email's existence is less observable.
  const valid = await bcrypt.compare(password, user?.passwordHash ?? "$2b$12$C6UzMDM.H6dfI/f/IKcEeO6Qfvo37Z9qKpPqTVHh1HPKQKGoZoBGa");
  if (!user || !valid || user.deletedAt) throw new AppError(401, "INVALID_CREDENTIALS", "Email hoặc mật khẩu không đúng.");
  assertActiveUser(user);
  await RefreshToken.init();
  return issueSession(user);
}

function verifiedRefresh(token) {
  if (!token) throw new AppError(401, "UNAUTHORIZED", "Vui lòng đăng nhập.");
  try {
    const payload = jwt.verify(token, secrets().refresh);
    if (typeof payload !== "object" || !mongoose.isValidObjectId(payload.sid) || !mongoose.isValidObjectId(payload.sub) || !payload.jti) throw new Error("Invalid payload");
    return payload;
  } catch {
    throw new AppError(401, "INVALID_TOKEN", "Phiên đăng nhập không còn hợp lệ.");
  }
}

export async function refreshAccount(token) {
  const payload = verifiedRefresh(token);
  await RefreshToken.init();
  return mongoose.connection.transaction(async (session) => {
    const now = new Date();
    const old = await RefreshToken.findOneAndUpdate(
      { _id: payload.sid, userId: payload.sub, tokenHash: hash(token), revokedAt: null, expiresAt: { $gt: now } },
      { $set: { revokedAt: now } }, { returnDocument: "after", session },
    );
    if (!old) throw new AppError(401, "INVALID_TOKEN", "Phiên đăng nhập không còn hợp lệ.");
    const user = await User.findById(payload.sub).session(session);
    assertActiveUser(user);
    return issueSession(user, session);
  });
}

export async function logoutAccount(token) {
  if (!token) return;
  let payload;
  try { payload = verifiedRefresh(token); } catch { return; }
  await RefreshToken.updateOne(
    { _id: payload.sid, userId: payload.sub, tokenHash: hash(token), revokedAt: null },
    { $set: { revokedAt: new Date() } },
  );
}
