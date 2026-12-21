import { getCurrentUser } from "../services/user.service.js";
import { success } from "../utils/response.js";

export async function me(req, res) {
  return success(res, await getCurrentUser(req.user.id), "Thông tin tài khoản.");
}
