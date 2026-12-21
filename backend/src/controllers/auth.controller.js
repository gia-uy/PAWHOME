import { registerAccount, requestPasswordReset, resendVerification, resetPassword, verifyEmail } from "../services/auth.service.js";
import { success } from "../utils/response.js";
import { AppError } from "../utils/appError.js";
import { loginAccount, logoutAccount, refreshAccount } from "../services/session.service.js";

const cookieName = "pawhome_refresh";
const cookieOptions = () => ({ httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/api/auth" });
function refreshCookie(req) {
  const pair = req.headers.cookie?.split(";").map((item) => item.trim()).find((item) => item.startsWith(`${cookieName}=`));
  return pair ? decodeURIComponent(pair.slice(cookieName.length + 1)) : null;
}
function assertTrustedOrigin(req) {
  const expected = process.env.FRONTEND_URL;
  if (!expected || req.get("origin") !== new URL(expected).origin) {
    throw new AppError(403, "FORBIDDEN", "Nguồn yêu cầu không hợp lệ.");
  }
}

export async function register(req, res) {
  const data = await registerAccount(req.body);
  return success(res, data, "Vui lòng kiểm tra email để xác minh tài khoản.", 201);
}

export async function verify(req, res) {
  const data = await verifyEmail(req.body);
  return success(res, data, "Email đã được xác minh.");
}

export async function resend(req, res) {
  await resendVerification(req.body);
  return success(res, null, "Nếu email đủ điều kiện, bạn sẽ nhận được liên kết xác minh. Vui lòng kiểm tra hộp thư và thư rác.");
}

export async function login(req, res) {
  const { data, refreshToken } = await loginAccount(req.body);
  res.cookie(cookieName, refreshToken, { ...cookieOptions(), maxAge: 7 * 24 * 60 * 60 * 1000 });
  return success(res, data, "Đăng nhập thành công.");
}

export async function refresh(req, res) {
  assertTrustedOrigin(req);
  const { data, refreshToken } = await refreshAccount(refreshCookie(req));
  res.cookie(cookieName, refreshToken, { ...cookieOptions(), maxAge: 7 * 24 * 60 * 60 * 1000 });
  return success(res, data, "Đã làm mới phiên đăng nhập.");
}

export async function logout(req, res) {
  assertTrustedOrigin(req);
  await logoutAccount(refreshCookie(req));
  res.clearCookie(cookieName, cookieOptions());
  return success(res, null, "Đã đăng xuất.");
}

export async function forgotPassword(req, res) {
  await requestPasswordReset(req.body);
  return success(res, null, "Nếu email đủ điều kiện, bạn sẽ nhận được liên kết đặt lại mật khẩu. Hãy kiểm tra hộp thư và thư rác.");
}

export async function completePasswordReset(req, res) {
  await resetPassword(req.body);
  return success(res, null, "Mật khẩu đã được cập nhật. Vui lòng đăng nhập lại.");
}
