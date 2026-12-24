import mongoose from "mongoose";
import { Report } from "../models/report.model.js";
import { AppError } from "../utils/appError.js";
import { validateReportInput } from "../validators/report.validator.js";

const dto = (row) => ({ _id: String(row._id), postId: String(row.postId), reason: row.reason, description: row.description ?? null, status: row.status, createdAt: row.createdAt.toISOString(), resolutionNote: row.resolutionNote ?? null, resolvedAt: row.resolvedAt?.toISOString() ?? null });

export function createReportService({ getPostSummary, reports = Report }) {
  if (typeof getPostSummary !== "function") throw new TypeError("getPostSummary is required");
  async function create(userId, input) {
    const data = validateReportInput(input);
    const post = await getPostSummary(data.postId);
    if (!post || post.deletedAt) throw new AppError(404, "NOT_FOUND", "Không tìm thấy bài đăng.");
    if (String(post.authorId) === userId) throw new AppError(403, "SELF_REPORT", "Không thể báo cáo bài đăng của chính mình.");
    const key = { reporterId: userId, postId: data.postId, status: "pending", deletedAt: null };
    if (await reports.exists(key)) throw new AppError(409, "DUPLICATE_REPORT", "Bạn đã có báo cáo đang chờ xử lý cho bài này.");
    try { return dto(await reports.create({ ...data, reporterId: userId })); }
    catch (error) { if (error.code === 11000) throw new AppError(409, "DUPLICATE_REPORT", "Bạn đã có báo cáo đang chờ xử lý cho bài này."); throw error; }
  }
  async function mine(userId, page = 1, limit = 12) {
    if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 100) throw new AppError(400, "VALIDATION_ERROR", "Phân trang không hợp lệ.");
    const query = { reporterId: new mongoose.Types.ObjectId(userId), deletedAt: null };
    const [total, rows] = await Promise.all([reports.countDocuments(query), reports.find(query).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit)]);
    return { items: rows.map(dto), page, limit, total, totalPages: Math.ceil(total / limit) };
  }
  return { create, mine };
}
