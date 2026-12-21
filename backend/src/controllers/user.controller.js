import { changePassword, getCurrentUser, updateCurrentUser } from "../services/user.service.js";
import { success } from "../utils/response.js";

export async function me(req, res) {
  return success(res, await getCurrentUser(req.user.id), "Thông tin tài khoản.");
}

export async function updateMe(req, res) {
  return success(res, await updateCurrentUser(req.user.id, req.body), "Hồ sơ đã được cập nhật.");
}

export async function updatePassword(req, res) {
  await changePassword(req.user.id, req.body);
  return success(res, null, "Mật khẩu đã được cập nhật. Vui lòng đăng nhập lại.");
}
