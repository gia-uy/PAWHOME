import { AppError } from "../utils/appError.js";

export function validateProfilePatch(input) {
  const errors = [];
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new AppError(400, "VALIDATION_ERROR", "Dữ liệu hồ sơ không hợp lệ.");
  const keys = Object.keys(input);
  for (const key of keys) if (!["name", "phone", "bio", "avatarId"].includes(key)) errors.push({ field: key, message: "Không được phép cập nhật trường này." });
  if (!keys.length) errors.push({ field: "profile", message: "Cần ít nhất một trường để cập nhật." });
  if ("name" in input && (typeof input.name !== "string" || input.name.trim().length < 2 || input.name.trim().length > 80)) errors.push({ field: "name", message: "Tên cần từ 2 đến 80 ký tự." });
  if ("phone" in input && input.phone !== null && (typeof input.phone !== "string" || !/^\+?\d{7,15}$/.test(input.phone))) errors.push({ field: "phone", message: "Số điện thoại cần 7–15 chữ số, có thể bắt đầu bằng +." });
  if ("bio" in input && input.bio !== null && (typeof input.bio !== "string" || input.bio.length > 300)) errors.push({ field: "bio", message: "Giới thiệu tối đa 300 ký tự." });
  if ("avatarId" in input) errors.push({ field: "avatarId", message: "Ảnh đại diện sẽ được hỗ trợ khi dịch vụ tải ảnh sẵn sàng." });
  if (errors.length) throw new AppError(400, "VALIDATION_ERROR", "Dữ liệu hồ sơ không hợp lệ.", errors);
  return { ...input, ...(typeof input.name === "string" ? { name: input.name.trim() } : {}) };
}
