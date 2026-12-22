import { AppError } from "../utils/appError.js";
import { REPORT_REASONS } from "../models/report.model.js";

export function validateReportInput(input) {
  const errors = [];
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new AppError(400, "VALIDATION_ERROR", "Báo cáo không hợp lệ.");
  for (const key of Object.keys(input)) if (!["postId", "reason", "description"].includes(key)) errors.push({ field: key, message: "Trường không được phép." });
  if (typeof input.postId !== "string" || !/^[a-f0-9]{24}$/i.test(input.postId)) errors.push({ field: "postId", message: "ID bài đăng không hợp lệ." });
  if (!REPORT_REASONS.includes(input.reason)) errors.push({ field: "reason", message: "Lý do không hợp lệ." });
  if (input.description !== undefined && input.description !== null && typeof input.description !== "string") errors.push({ field: "description", message: "Mô tả không hợp lệ." });
  const description = typeof input.description === "string" ? input.description.trim() : null;
  if (description && description.length > 500) errors.push({ field: "description", message: "Mô tả tối đa 500 ký tự." });
  if (input.reason === "other" && !description) errors.push({ field: "description", message: "Vui lòng mô tả lý do khác." });
  if (errors.length) throw new AppError(400, "VALIDATION_ERROR", "Báo cáo không hợp lệ.", errors);
  return { postId: input.postId, reason: input.reason, description: description || null };
}
