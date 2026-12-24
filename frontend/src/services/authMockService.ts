import { mockLoginUser, mockRegisteredUserId, mockVerificationToken, mockResetPasswordToken, type LoginScenario, type RegisterScenario,
  type VerificationScenario, type ResendVerificationScenario, type ForgotPasswordScenario, type ResetPasswordScenario } from "../mocks/auth.mock";
import { loginSchema, registerSchema, resendVerificationSchema, resetPasswordSchema } from "../schemas/auth.schema";
import type { ApiResult, AuthData, LoginInput, RegisterData, RegisterInput,
  VerifyEmailInput, VerifyEmailData, ResendVerificationInput, ForgotPasswordInput, ResetPasswordInput } from "../types/auth";

function failure(code: string, message: string,
  errors: { field: string; message: string }[] = []): Extract<ApiResult<never>, { success: false }> {
  return { success: false, data: null, code, message, errors };
}

/** Only the dedicated fixture may enter this preview; never a real URL token. */
export async function mockVerifyEmail(
  input: VerifyEmailInput, scenario: VerificationScenario = "success",
): Promise<ApiResult<VerifyEmailData>> {
  if (process.env.NODE_ENV === "production") {
    return failure("SERVICE_UNAVAILABLE", "Chức năng xác minh đang được hoàn thiện. Vui lòng quay lại sau.");
  }
  if (input.token !== mockVerificationToken) {
    return failure("INVALID_TOKEN", "Liên kết không hợp lệ hoặc đã được sử dụng.");
  }
  await new Promise((resolve) => setTimeout(resolve, 650));
  switch (scenario) {
    case "expired": return failure("TOKEN_EXPIRED", "Liên kết xác minh đã hết hạn. Bạn có thể yêu cầu liên kết mới.");
    case "invalid":
    case "used": return failure("INVALID_TOKEN", "Liên kết không hợp lệ hoặc đã được sử dụng. Bạn có thể yêu cầu liên kết mới.");
    case "rate-limit": return failure("RATE_LIMIT_EXCEEDED", "Bạn đã thử quá nhiều lần. Vui lòng đợi một lát rồi thử lại.");
    case "network": return failure("NETWORK_ERROR", "Chưa thể xác nhận kết quả. Kiểm tra kết nối rồi thử lại.");
    case "server": return failure("INTERNAL_ERROR", "Chưa thể xác nhận kết quả. Vui lòng thử lại sau.");
    default: return { success: true, data: { isEmailVerified: true }, message: "Xác minh email thành công." };
  }
}

async function mockEmailLinkRequest(
  input: ResendVerificationInput, scenario: ResendVerificationScenario, purpose: "verification" | "password-reset",
): Promise<ApiResult<null>> {
  if (process.env.NODE_ENV === "production") {
    return failure("SERVICE_UNAVAILABLE", "Chức năng gửi lại liên kết đang được hoàn thiện. Vui lòng quay lại sau.");
  }
  await new Promise((resolve) => setTimeout(resolve, 650));
  const parsed = resendVerificationSchema.safeParse(input);
  if (!parsed.success) {
    return failure("VALIDATION_ERROR", "Vui lòng kiểm tra email.",
      parsed.error.issues.map((issue) => ({ field: String(issue.path[0]), message: issue.message })));
  }
  switch (scenario) {
    case "validation": return failure("VALIDATION_ERROR", "Vui lòng kiểm tra email.", [{ field: "email", message: "Email không hợp lệ. Vui lòng kiểm tra lại." }]);
    case "rate-limit": return failure("RATE_LIMIT_EXCEEDED", "Bạn đã yêu cầu quá nhiều lần. Vui lòng đợi một lát rồi thử lại.");
    case "network": return failure("NETWORK_ERROR", "Chưa thể xác nhận yêu cầu. Kiểm tra kết nối rồi thử lại.");
    case "server": return failure("INTERNAL_ERROR", "Chưa thể hoàn tất yêu cầu. Vui lòng thử lại sau.");
    default: return { success: true, data: null, message: purpose === "verification"
      ? "Nếu email đủ điều kiện, bạn sẽ nhận được liên kết xác minh. Vui lòng kiểm tra hộp thư và thư rác."
      : "Nếu email đủ điều kiện, bạn sẽ nhận được liên kết đặt lại mật khẩu. Hãy kiểm tra hộp thư và thư rác." };
  }
}

export function mockResendVerification(input: ResendVerificationInput, scenario: ResendVerificationScenario = "success") {
  return mockEmailLinkRequest(input, scenario, "verification");
}

export function mockForgotPassword(input: ForgotPasswordInput, scenario: ForgotPasswordScenario = "success") {
  return mockEmailLinkRequest(input, scenario, "password-reset");
}

/** Does not change credentials or revoke sessions; accepts only its own fixture. */
export async function mockResetPassword(input: ResetPasswordInput, scenario: ResetPasswordScenario = "success"): Promise<ApiResult<null>> {
  if (process.env.NODE_ENV === "production") {
    return failure("SERVICE_UNAVAILABLE", "Chức năng đặt lại mật khẩu đang được hoàn thiện. Vui lòng quay lại sau.");
  }
  if (input.token !== mockResetPasswordToken) return failure("INVALID_TOKEN", "Liên kết không hợp lệ hoặc đã được sử dụng.");
  await new Promise((resolve) => setTimeout(resolve, 650));
  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return failure("VALIDATION_ERROR", "Vui lòng kiểm tra mật khẩu mới.",
      parsed.error.issues.map((issue) => ({ field: String(issue.path[0]), message: issue.message })));
  }
  switch (scenario) {
    case "expired": return failure("TOKEN_EXPIRED", "Liên kết đặt lại mật khẩu đã hết hạn. Vui lòng yêu cầu liên kết mới.");
    case "invalid":
    case "used": return failure("INVALID_TOKEN", "Liên kết không hợp lệ hoặc đã được sử dụng. Vui lòng yêu cầu liên kết mới.");
    case "validation": return failure("VALIDATION_ERROR", "Vui lòng kiểm tra mật khẩu mới.", [{ field: "password", message: "Mật khẩu mới chưa hợp lệ. Vui lòng kiểm tra lại." }]);
    case "rate-limit": return failure("RATE_LIMIT_EXCEEDED", "Bạn đã thử quá nhiều lần. Vui lòng đợi một lát rồi thử lại.");
    case "network": return failure("NETWORK_ERROR", "Chưa thể xác nhận kết quả. Kiểm tra kết nối rồi thử lại.");
    case "server": return failure("INTERNAL_ERROR", "Chưa thể xác nhận kết quả. Vui lòng thử lại sau.");
    default: return { success: true, data: null, message: "Đã cập nhật mật khẩu. Vui lòng đăng nhập lại." };
  }
}

/** Contract preview only: no User is persisted and no email is sent. */
export async function mockRegister(
  input: RegisterInput,
  scenario: RegisterScenario = "success",
): Promise<ApiResult<RegisterData>> {
  if (process.env.NODE_ENV === "production") {
    return failure("SERVICE_UNAVAILABLE", "Chức năng đăng ký đang được hoàn thiện. Vui lòng quay lại sau.");
  }

  await new Promise((resolve) => setTimeout(resolve, 650));
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) {
    return failure("VALIDATION_ERROR", "Vui lòng kiểm tra lại thông tin.",
      parsed.error.issues.map((issue) => ({ field: String(issue.path[0]), message: issue.message })));
  }

  switch (scenario) {
    case "duplicate":
      return failure("EMAIL_ALREADY_EXISTS", "Email này đã được đăng ký. Bạn có thể đăng nhập hoặc dùng email khác.", [
        { field: "email", message: "Email này đã được đăng ký." },
      ]);
    case "validation":
      return failure("VALIDATION_ERROR", "Vui lòng kiểm tra lại thông tin.", [
        { field: "name", message: "Họ và tên chưa hợp lệ. Vui lòng kiểm tra lại." },
      ]);
    case "rate-limit":
      return failure("RATE_LIMIT_EXCEEDED", "Bạn đã thử quá nhiều lần. Vui lòng đợi một lát rồi thử lại.");
    case "network":
      return failure("NETWORK_ERROR", "Không thể kết nối. Kiểm tra đường truyền rồi thử lại.");
    case "server":
      return failure("INTERNAL_ERROR", "Chưa thể hoàn tất yêu cầu. Vui lòng thử lại sau.");
    default:
      return {
        success: true,
        data: { userId: mockRegisteredUserId, isEmailVerified: false },
        message: "Vui lòng kiểm tra email để xác minh tài khoản.",
      };
  }
}

/** Dev/test adapter only. Never creates cookies, sessions or authorization. */
export async function mockLogin(
  input: LoginInput,
  scenario: LoginScenario = "success",
): Promise<ApiResult<AuthData>> {
  if (process.env.NODE_ENV === "production") {
    return failure("SERVICE_UNAVAILABLE", "Chức năng đăng nhập đang được hoàn thiện. Vui lòng quay lại sau.");
  }

  await new Promise((resolve) => setTimeout(resolve, 650));
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) {
    return failure("VALIDATION_ERROR", "Vui lòng kiểm tra lại thông tin.",
      parsed.error.issues.map((issue) => ({ field: String(issue.path[0]), message: issue.message })));
  }

  switch (scenario) {
    case "invalid":
      return failure("INVALID_CREDENTIALS", "Email hoặc mật khẩu chưa đúng. Vui lòng kiểm tra lại.");
    case "unverified":
      return failure("EMAIL_NOT_VERIFIED", "Email chưa được xác minh. Hãy mở liên kết trong email xác minh trước khi đăng nhập.");
    case "locked":
      return failure("ACCOUNT_LOCKED", "Tài khoản đã bị khóa. Vui lòng liên hệ nhóm hỗ trợ PawHome.");
    case "validation":
      return failure("VALIDATION_ERROR", "Vui lòng kiểm tra lại email.", [
        { field: "email", message: "Email không hợp lệ. Vui lòng kiểm tra lại." },
      ]);
    case "rate-limit":
      return failure("RATE_LIMIT_EXCEEDED", "Bạn đã thử quá nhiều lần. Vui lòng đợi một lát rồi thử lại.");
    case "network":
      return failure("NETWORK_ERROR", "Không thể kết nối. Kiểm tra đường truyền rồi thử lại.");
    default:
      return {
        success: true,
        data: {
          accessToken: "preview-only-not-a-jwt",
          user: { ...mockLoginUser, email: parsed.data.email },
        },
        message: "Đăng nhập thành công.",
      };
  }
}
