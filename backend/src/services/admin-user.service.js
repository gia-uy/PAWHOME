import mongoose from "mongoose";
import { User } from "../models/user.model.js";
import { RefreshToken } from "../models/refresh-token.model.js";
import { AppError } from "../utils/appError.js";
import { userDto } from "./session.service.js";

const invalid = (field) => new AppError(400, "VALIDATION_ERROR", "Dữ liệu không hợp lệ.", [{ field, message: "Giá trị không hợp lệ." }]);
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const dto = (user) => ({ ...userDto(user), isLocked: user.isLocked, deletedAt: user.deletedAt?.toISOString() ?? null, createdAt: user.createdAt.toISOString(), updatedAt: user.updatedAt.toISOString() });

function validId(id) {
  if (!/^[a-f\d]{24}$/i.test(id ?? "")) throw invalid("id");
  return id;
}

function isSelf(adminId, id) {
  return String(adminId).toLowerCase() === id.toLowerCase();
}

export async function listAdminUsers(query) {
  const keyword = typeof query.keyword === "string" ? query.keyword.trim() : "";
  if (keyword.length > 100 || (query.keyword !== undefined && typeof query.keyword !== "string")) throw invalid("keyword");
  if (query.isLocked !== undefined && !["true", "false"].includes(query.isLocked)) throw invalid("isLocked");
  const page = query.page === undefined ? 1 : Number(query.page);
  const limit = query.limit === undefined ? 12 : Number(query.limit);
  if (!Number.isInteger(page) || page < 1) throw invalid("page");
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw invalid("limit");
  const filter = { deletedAt: null };
  if (query.isLocked !== undefined) filter.isLocked = query.isLocked === "true";
  if (keyword) filter.$or = [{ name: new RegExp(escapeRegex(keyword), "i") }, { email: new RegExp(escapeRegex(keyword), "i") }];
  const [items, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit),
    User.countDocuments(filter),
  ]);
  return { items: items.map(dto), page, limit, total, totalPages: Math.ceil(total / limit) };
}

export async function setAdminUserLock(adminId, id, input) {
  validId(id);
  if (isSelf(adminId, id)) throw new AppError(403, "FORBIDDEN", "Bạn không thể tự khóa hoặc mở khóa tài khoản của mình.");
  if (!input || typeof input !== "object" || Array.isArray(input) || Object.keys(input).length !== 1 || typeof input.isLocked !== "boolean") throw invalid("isLocked");
  return mongoose.connection.transaction(async (session) => {
    const user = await User.findOneAndUpdate({ _id: id, deletedAt: null }, { $set: { isLocked: input.isLocked } }, { returnDocument: "after", session, runValidators: true });
    if (!user) throw new AppError(404, "NOT_FOUND", "Không tìm thấy tài khoản.");
    if (input.isLocked) await RefreshToken.updateMany({ userId: id, revokedAt: null }, { $set: { revokedAt: new Date() } }, { session });
    return dto(user);
  });
}

export async function deleteAdminUser(adminId, id) {
  validId(id);
  if (isSelf(adminId, id)) throw new AppError(403, "FORBIDDEN", "Bạn không thể tự xóa tài khoản của mình.");
  return mongoose.connection.transaction(async (session) => {
    const user = await User.findOneAndUpdate({ _id: id, deletedAt: null }, { $set: { deletedAt: new Date() } }, { returnDocument: "after", session });
    if (!user) throw new AppError(404, "NOT_FOUND", "Không tìm thấy tài khoản.");
    await RefreshToken.updateMany({ userId: id, revokedAt: null }, { $set: { revokedAt: new Date() } }, { session });
    return { userId: id, deleted: true };
  });
}
