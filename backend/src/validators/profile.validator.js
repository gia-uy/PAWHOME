import { AppError } from "../utils/appError.js";
import { readFileSync } from "node:fs";

const locations = JSON.parse(readFileSync(new URL("../../../shared/locations.json", import.meta.url), "utf8").replace(/^\uFEFF/, ""));
const wardsByCity = new Map(locations.provinces.map(({ code, wards }) => [code, new Set(wards.map(({ code: wardCode }) => wardCode))]));

export function validateProfilePatch(input) {
  const errors = [];
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new AppError(400, "VALIDATION_ERROR", "Dữ liệu hồ sơ không hợp lệ.");
  const keys = Object.keys(input);
  for (const key of keys) if (!["name", "phone", "bio", "avatarId", "city", "area"].includes(key)) errors.push({ field: key, message: "Không được phép cập nhật trường này." });
  if (!keys.length) errors.push({ field: "profile", message: "Cần ít nhất một trường để cập nhật." });
  if ("name" in input && (typeof input.name !== "string" || input.name.trim().length < 2 || input.name.trim().length > 80)) errors.push({ field: "name", message: "Tên cần từ 2 đến 80 ký tự." });
  if ("phone" in input && input.phone !== null && (typeof input.phone !== "string" || !/^\+?\d{7,15}$/.test(input.phone))) errors.push({ field: "phone", message: "Số điện thoại cần 7–15 chữ số, có thể bắt đầu bằng +." });
  if ("bio" in input && input.bio !== null && (typeof input.bio !== "string" || input.bio.length > 300)) errors.push({ field: "bio", message: "Giới thiệu tối đa 300 ký tự." });
  if ("avatarId" in input && input.avatarId !== null && (typeof input.avatarId !== "string" || !/^[a-f\d]{24}$/i.test(input.avatarId))) errors.push({ field: "avatarId", message: "ID ảnh đại diện không hợp lệ." });
  if ("city" in input || "area" in input) {
    if (!("city" in input) || !("area" in input)) errors.push({ field: "city", message: "Cần gửi cả tỉnh/thành và xã/phường." });
    else if (input.city === null && input.area === null) { /* Clear both fields. */ }
    else {
      if (typeof input.city !== "string" || !wardsByCity.has(input.city)) errors.push({ field: "city", message: "Mã tỉnh/thành không hợp lệ." });
      if (typeof input.area !== "string" || !wardsByCity.get(input.city)?.has(input.area)) errors.push({ field: "area", message: "Mã xã/phường không thuộc tỉnh/thành đã chọn." });
    }
  }
  if (errors.length) throw new AppError(400, "VALIDATION_ERROR", "Dữ liệu hồ sơ không hợp lệ.", errors);
  return { ...input, ...(typeof input.name === "string" ? { name: input.name.trim() } : {}) };
}
