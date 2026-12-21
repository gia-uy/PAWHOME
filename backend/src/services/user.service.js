import { User } from "../models/user.model.js";
import { AppError } from "../utils/appError.js";
import { userDto } from "./session.service.js";

export async function getCurrentUser(userId) {
  const user = await User.findById(userId);
  if (!user || user.deletedAt) throw new AppError(401, "INVALID_TOKEN", "Phiên truy cập không còn hợp lệ.");
  return userDto(user);
}
