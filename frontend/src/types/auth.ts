import type {
  LayoutAuthData,
  LayoutUserProfile,
} from "@/components/layout/layoutAuth.types";

// Reuse Uy's handover types until the shared AuthContext is integrated.
export type UserProfile = LayoutUserProfile;
export type AuthData = LayoutAuthData;

export type ApiResult<T> =
  | { success: true; data: T; message: string }
  | {
      success: false;
      data: null;
      code: string;
      message: string;
      errors: { field: string; message: string }[];
    };

export type LoginInput = { email: string; password: string };
export type LoginAction = (input: LoginInput) => Promise<ApiResult<AuthData>>;

export type RegisterInput = {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
};
export type RegisterData = { userId: string; isEmailVerified: false };
export type RegisterAction = (input: RegisterInput) => Promise<ApiResult<RegisterData>>;

export type VerifyEmailInput = { token: string };
export type VerifyEmailData = { isEmailVerified: true };
export type VerifyEmailAction = (input: VerifyEmailInput) => Promise<ApiResult<VerifyEmailData>>;
export type EmailLinkRequestInput = { email: string };
export type EmailLinkRequestAction = (input: EmailLinkRequestInput) => Promise<ApiResult<null>>;
export type ResendVerificationInput = EmailLinkRequestInput;
export type ResendVerificationAction = EmailLinkRequestAction;

export type ForgotPasswordInput = EmailLinkRequestInput;
export type ForgotPasswordAction = EmailLinkRequestAction;
export type ResetPasswordInput = { token: string; password: string; confirmPassword: string };
export type ResetPasswordFields = Pick<ResetPasswordInput, "password" | "confirmPassword">;
export type ResetPasswordAction = (input: ResetPasswordInput) => Promise<ApiResult<null>>;
export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}
