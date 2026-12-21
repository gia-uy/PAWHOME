"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { ArrowRight, CheckCircle2, Eye, EyeOff, LockKeyhole, Mail, TriangleAlert, UserRound } from "lucide-react";
import { Button, Input } from "@/components/ui";
import { registerResolver } from "@/schemas/auth.schema";
import type { RegisterAction, RegisterInput } from "@/types/auth";

interface RegisterFormProps {
  registerAccount: RegisterAction;
  preview?: boolean;
  disabled?: boolean;
}

export function RegisterForm({ registerAccount, preview = false, disabled = false }: RegisterFormProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);
  const resultRef = useRef<HTMLHeadingElement>(null);
  const inFlight = useRef(false);
  const { register, handleSubmit, setError, clearErrors, reset,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({
    resolver: registerResolver,
    defaultValues: { name: "", email: "", password: "", confirmPassword: "" },
    mode: "onTouched", reValidateMode: "onChange",
  });
  const busy = disabled || isSubmitting;

  useEffect(() => {
    if (submittedEmail) resultRef.current?.focus();
  }, [submittedEmail]);

  async function submit(input: RegisterInput) {
    clearErrors();
    try {
      const result = await registerAccount(input);
      if (!result.success) {
        let focused = false;
        for (const error of result.errors) {
          if (["name", "email", "password", "confirmPassword"].includes(error.field)) {
            setError(error.field as keyof RegisterInput, { type: "server", message: error.message }, { shouldFocus: !focused });
            focused = true;
          }
        }
        setError("root.server", { type: result.code, message: result.message });
        return;
      }
      // Discard the form credentials; confirmation only needs the submitted email.
      reset();
      setShowPassword(false);
      setShowConfirmation(false);
      setSubmittedEmail(input.email);
    } catch {
      setError("root.server", { type: "NETWORK_ERROR", message: "Không thể hoàn tất yêu cầu. Vui lòng thử lại." });
    }
  }

  if (submittedEmail) {
    return (
      <section aria-labelledby="auth-register-result" className="space-y-5">
        <div className="rounded-card border border-success/25 bg-success-soft p-5">
          <CheckCircle2 size={28} className="mb-3 text-success" aria-hidden="true" />
          <h2 id="auth-register-result" ref={resultRef} tabIndex={-1} className="rounded font-heading text-2xl font-bold text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-dark">
            {preview ? "Đã hoàn tất bước thử đăng ký" : "Kiểm tra email của bạn"}
          </h2>
          <p role="status" className="mt-3 break-words text-sm leading-6 text-text">
            {preview ? <>Thông tin của <strong>{submittedEmail}</strong> đã được kiểm tra bằng dữ liệu mô phỏng. Chưa tạo tài khoản và chưa gửi email.</>
              : <>Hãy kiểm tra hộp thư <strong>{submittedEmail}</strong> và mở liên kết xác minh trước khi đăng nhập. Liên kết có hiệu lực trong 24 giờ.</>}
          </p>
        </div>
        <Link href="/login" className="flex min-h-12 items-center justify-center gap-2 rounded-button bg-primary-dark px-5 py-3 text-sm font-bold text-white hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-dark focus-visible:ring-offset-2">
          Đến trang đăng nhập <ArrowRight size={18} aria-hidden="true" />
        </Link>
        {preview && <Button variant="ghost" onClick={() => setSubmittedEmail(null)} className="w-full">Quay lại biểu mẫu thử</Button>}
      </section>
    );
  }

  return (
    <form noValidate aria-label="Đăng ký PawHome" aria-busy={isSubmitting} className="space-y-5"
      onSubmit={(event) => {
        event.preventDefault();
        if (disabled || inFlight.current) return;
        inFlight.current = true;
        void handleSubmit(submit)(event).finally(() => { inFlight.current = false; });
      }} onChange={() => clearErrors("root")}>
      <div className="relative">
        <Input {...register("name")} id="auth-register-name" label="Họ và tên" autoComplete="name" maxLength={80}
          required disabled={disabled} readOnly={isSubmitting} placeholder="Tên bạn muốn mọi người gọi"
          error={errors.name?.message} className="h-12 pl-11 text-base" />
        <UserRound size={18} className="pointer-events-none absolute left-4 top-[43px] text-text-muted" aria-hidden="true" />
      </div>
      <div className="relative">
        <Input {...register("email")} id="auth-register-email" label="Email" type="email" autoComplete="email"
          inputMode="email" autoCapitalize="none" spellCheck={false} maxLength={254} required disabled={disabled}
          readOnly={isSubmitting} placeholder="ban@example.com" error={errors.email?.message} className="h-12 pl-11 text-base" />
        <Mail size={18} className="pointer-events-none absolute left-4 top-[43px] text-text-muted" aria-hidden="true" />
      </div>

      <div>
        <div className="relative">
          <Input {...register("password", { deps: ["confirmPassword"] })} id="auth-register-password" label="Mật khẩu"
            type={showPassword ? "text" : "password"} autoComplete="new-password" required disabled={disabled}
            readOnly={isSubmitting} aria-describedby="auth-register-password-hint" placeholder="Tạo mật khẩu của bạn"
            error={errors.password?.message} className="h-12 pl-11 pr-12 text-base" />
          <LockKeyhole size={18} className="pointer-events-none absolute left-4 top-[43px] text-text-muted" aria-hidden="true" />
          <button type="button" disabled={busy} aria-controls="auth-register-password" aria-pressed={showPassword}
            aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"} onClick={() => setShowPassword((value) => !value)}
            className="absolute right-1 top-[30px] flex size-11 items-center justify-center rounded-input text-text-muted hover:text-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-dark disabled:opacity-50">
            {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
          </button>
        </div>
        <p id="auth-register-password-hint" className="mt-2 text-xs leading-5 text-text-muted">
          Có chữ và số, dài 8–72 byte UTF-8. Chữ có dấu có thể chiếm nhiều byte.
        </p>
      </div>

      <div className="relative">
        <Input {...register("confirmPassword")} id="auth-register-confirm-password" label="Xác nhận mật khẩu"
          type={showConfirmation ? "text" : "password"} autoComplete="new-password" required disabled={disabled}
          readOnly={isSubmitting} placeholder="Nhập lại mật khẩu" error={errors.confirmPassword?.message} className="h-12 pl-11 pr-12 text-base" />
        <LockKeyhole size={18} className="pointer-events-none absolute left-4 top-[43px] text-text-muted" aria-hidden="true" />
        <button type="button" disabled={busy} aria-controls="auth-register-confirm-password" aria-pressed={showConfirmation}
          aria-label={showConfirmation ? "Ẩn mật khẩu xác nhận" : "Hiện mật khẩu xác nhận"} onClick={() => setShowConfirmation((value) => !value)}
          className="absolute right-1 top-[30px] flex size-11 items-center justify-center rounded-input text-text-muted hover:text-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-dark disabled:opacity-50">
          {showConfirmation ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
        </button>
      </div>

      {errors.root?.server?.message && (
        <div role="alert" className="flex gap-3 rounded-input border border-danger/25 bg-secondary-soft/50 p-4 text-sm leading-6 text-text">
          <TriangleAlert size={19} className="mt-0.5 shrink-0 text-danger" aria-hidden="true" /><p>{errors.root.server.message}</p>
        </div>
      )}
      <p className="flex items-start gap-2 text-xs leading-5 text-text-muted">
        <Mail size={16} className="mt-0.5 shrink-0 text-primary-dark" aria-hidden="true" />
        Bạn cần xác minh email trước khi đăng nhập. Không có phí tạo tài khoản.
      </p>
      <Button type="submit" isLoading={isSubmitting} disabled={disabled} data-testid="auth-register-submit"
        className="min-h-12 w-full bg-primary-dark text-base hover:brightness-95">
        {isSubmitting ? "Đang tạo tài khoản…" : "Tạo tài khoản"}
        {!isSubmitting && <ArrowRight size={19} aria-hidden="true" />}
      </Button>
    </form>
  );
}
