import { patchApi, requestApi } from "@/lib/apiClient";
import type { ApiResult, AuthData, ChangePasswordInput, ForgotPasswordInput, LoginInput, RegisterData, RegisterInput, ResendVerificationInput, ResetPasswordInput, VerifyEmailData, VerifyEmailInput } from "@/types/auth";

export function loginAccount(input: LoginInput): Promise<ApiResult<AuthData>> {
  return requestApi("/auth/login", input);
}

export function refreshAccount(): Promise<ApiResult<AuthData>> {
  return requestApi("/auth/refresh", {});
}

export function logoutAccount(): Promise<ApiResult<null>> {
  return requestApi("/auth/logout", {});
}

export function registerAccount(input: RegisterInput): Promise<ApiResult<RegisterData>> {
  return requestApi("/auth/register", input);
}

export function verifyEmail(input: VerifyEmailInput): Promise<ApiResult<VerifyEmailData>> {
  return requestApi("/auth/verify-email", input);
}

export function resendVerification(input: ResendVerificationInput): Promise<ApiResult<null>> {
  return requestApi("/auth/resend-verification", input);
}

export function requestPasswordReset(input: ForgotPasswordInput): Promise<ApiResult<null>> {
  return requestApi("/auth/forgot-password", input);
}

export function resetPassword(input: ResetPasswordInput): Promise<ApiResult<null>> {
  return requestApi("/auth/reset-password", input);
}

export function changePassword(input: ChangePasswordInput): Promise<ApiResult<null>> {
  return patchApi("/users/me/password", input);
}
