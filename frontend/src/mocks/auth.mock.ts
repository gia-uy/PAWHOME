import type { UserProfile } from "@/types/auth";

export const loginScenarios = [
  { value: "success", label: "Thông tin hợp lệ" },
  { value: "invalid", label: "Sai email hoặc mật khẩu" },
  { value: "unverified", label: "Email chưa xác minh" },
  { value: "locked", label: "Tài khoản bị khóa" },
  { value: "validation", label: "Lỗi field từ máy chủ" },
  { value: "rate-limit", label: "Quá nhiều yêu cầu" },
  { value: "network", label: "Mất kết nối" },
] as const;

export type LoginScenario = (typeof loginScenarios)[number]["value"];

export const registerScenarios = [
  { value: "success", label: "Đăng ký hợp lệ (mô phỏng)" },
  { value: "duplicate", label: "Email đã được đăng ký" },
  { value: "validation", label: "Lỗi field từ máy chủ" },
  { value: "rate-limit", label: "Quá nhiều yêu cầu" },
  { value: "network", label: "Mất kết nối" },
  { value: "server", label: "Lỗi máy chủ" },
] as const;

export type RegisterScenario = (typeof registerScenarios)[number]["value"];
export const mockRegisteredUserId = "000000000000000000000003";

export const verificationScenarios = [
  { value: "success", label: "Xác minh hợp lệ (mô phỏng)" },
  { value: "expired", label: "Liên kết hết hạn" },
  { value: "invalid", label: "Liên kết không hợp lệ" },
  { value: "used", label: "Liên kết đã dùng" },
  { value: "rate-limit", label: "Quá nhiều yêu cầu" },
  { value: "network", label: "Mất kết nối" },
  { value: "server", label: "Lỗi máy chủ" },
] as const;
export type VerificationScenario = (typeof verificationScenarios)[number]["value"];
export const mockVerificationToken = "preview-email-verification-only";

export const resendVerificationScenarios = [
  { value: "success", label: "Yêu cầu được tiếp nhận (mô phỏng)" },
  { value: "validation", label: "Lỗi email từ máy chủ" },
  { value: "rate-limit", label: "Quá nhiều yêu cầu" },
  { value: "network", label: "Mất kết nối" },
  { value: "server", label: "Lỗi máy chủ" },
] as const;
export type ResendVerificationScenario = (typeof resendVerificationScenarios)[number]["value"];

export const forgotPasswordScenarios = resendVerificationScenarios;
export type ForgotPasswordScenario = ResendVerificationScenario;
export const mockResetPasswordToken = "preview-password-reset-only";
export const resetPasswordScenarios = [
  { value: "success", label: "Đặt lại hợp lệ (mô phỏng)" },
  { value: "expired", label: "Liên kết hết hạn" },
  { value: "invalid", label: "Liên kết không hợp lệ" },
  { value: "used", label: "Liên kết đã dùng" },
  { value: "validation", label: "Lỗi mật khẩu từ máy chủ" },
  { value: "rate-limit", label: "Quá nhiều yêu cầu" },
  { value: "network", label: "Mất kết nối" },
  { value: "server", label: "Lỗi máy chủ" },
] as const;
export type ResetPasswordScenario = (typeof resetPasswordScenarios)[number]["value"];

export const mockLoginUser: UserProfile = {
  _id: "000000000000000000000002",
  name: "Người dùng thử",
  email: "demo@example.com",
  avatarId: null,
  avatarUrl: null,
  phone: null,
  bio: null,
  city: null,
  area: null,
  role: "user",
  isEmailVerified: true,
};
