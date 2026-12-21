import { z } from "zod";
import type { FieldError, FieldErrors, FieldValues, Resolver } from "react-hook-form";
import type { ChangePasswordInput, LoginInput, RegisterInput, ResendVerificationInput, ResetPasswordFields } from "@/types/auth";

const emailSchema = z.string().trim().toLowerCase().min(1, "Vui lòng nhập email.")
  .max(254, "Email không được vượt quá 254 ký tự.")
  .email("Vui lòng nhập email hợp lệ.");

// Login checks credential presence, not the password policy for new accounts.
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Vui lòng nhập mật khẩu."),
});

const utf8Encoder = new TextEncoder();

// This creation policy is shared with reset later, never with login credentials.
export const newPasswordSchema = z.string().min(1, "Vui lòng nhập mật khẩu.")
  .superRefine((password, context) => {
    if (!password) return;
    const bytes = utf8Encoder.encode(password).length;
    if (bytes < 8 || bytes > 72) {
      context.addIssue({ code: "custom", message: "Mật khẩu phải dài từ 8 đến 72 byte UTF-8." });
    }
    if (!/\p{L}/u.test(password) || !/[0-9]/.test(password)) {
      context.addIssue({ code: "custom", message: "Mật khẩu cần có ít nhất một chữ và một số." });
    }
  });

const passwordConfirmationShape = {
  password: newPasswordSchema,
  confirmPassword: z.string().min(1, "Vui lòng xác nhận mật khẩu."),
};
const passwordsMatch = (values: { password: string; confirmPassword: string }) => values.password === values.confirmPassword;
const confirmationError = { path: ["confirmPassword"], message: "Mật khẩu xác nhận chưa khớp." };

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Họ và tên cần ít nhất 2 ký tự.")
    .max(80, "Họ và tên không được vượt quá 80 ký tự."),
  email: emailSchema,
  ...passwordConfirmationShape,
}).refine(passwordsMatch, confirmationError);

export const resetPasswordFieldsSchema = z.object(passwordConfirmationShape).refine(passwordsMatch, confirmationError);
export const resetPasswordSchema = z.object({
  token: z.string().refine((value) => value.trim().length > 0, "Liên kết đặt lại mật khẩu chưa hợp lệ."),
  ...passwordConfirmationShape,
}).refine(passwordsMatch, confirmationError);

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Vui lòng nhập mật khẩu hiện tại."),
  newPassword: newPasswordSchema,
  confirmPassword: z.string().min(1, "Vui lòng xác nhận mật khẩu."),
}).refine((values) => values.newPassword === values.confirmPassword, confirmationError);

// Both auth forms have flat field errors and use the same installed Zod/RHF.
function createAuthResolver<T extends FieldValues>(schema: z.ZodType<T>): Resolver<T> {
  return (values) => {
    const result = schema.safeParse(values);
    if (result.success) return { values: result.data, errors: {} };

    const errors: Record<string, FieldError> = Object.create(null);
    for (const issue of result.error.issues) {
      const field = issue.path[0];
      if (typeof field === "string" && Object.hasOwn(values, field) && !errors[field]) {
        errors[field] = { type: issue.code, message: issue.message };
      }
    }
    return { values: {}, errors: errors as FieldErrors<T> };
  };
}

export const loginResolver = createAuthResolver<LoginInput>(loginSchema);
export const registerResolver = createAuthResolver<RegisterInput>(registerSchema);
export const resetPasswordResolver = createAuthResolver<ResetPasswordFields>(resetPasswordFieldsSchema);
export const changePasswordResolver = createAuthResolver<ChangePasswordInput>(changePasswordSchema);

export const emailLinkRequestSchema = z.object({ email: emailSchema });
export const resendVerificationSchema = emailLinkRequestSchema;
export const resendVerificationResolver = createAuthResolver<ResendVerificationInput>(resendVerificationSchema);
export const forgotPasswordSchema = emailLinkRequestSchema;
