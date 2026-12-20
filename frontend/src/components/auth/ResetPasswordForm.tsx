"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { Check, CheckCircle2, Eye, EyeOff, LockKeyhole, TriangleAlert } from "lucide-react";
import { Button, Input } from "@/components/ui";
import { resetPasswordResolver } from "@/schemas/auth.schema";
import type { AuthLinkTokenState } from "@/lib/auth-verification";
import type { ResetPasswordAction, ResetPasswordFields } from "@/types/auth";

interface ResetPasswordFormProps {
  tokenState: AuthLinkTokenState;
  resetPassword: ResetPasswordAction;
  preview?: boolean;
  disabled?: boolean;
}

export function ResetPasswordForm({ tokenState, resetPassword, preview = false, disabled = false }: ResetPasswordFormProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [complete, setComplete] = useState(false);
  const inFlight = useRef(false);
  const resultRef = useRef<HTMLHeadingElement>(null);
  const { register, handleSubmit, setError, clearErrors, reset, formState: { errors, isSubmitting } } = useForm<ResetPasswordFields>({
    resolver: resetPasswordResolver, defaultValues: { password: "", confirmPassword: "" }, mode: "onTouched", reValidateMode: "onChange",
  });

  const resultCode = errors.root?.server?.type;
  useEffect(() => {
    if (complete || resultCode === "TOKEN_EXPIRED" || resultCode === "INVALID_TOKEN") resultRef.current?.focus();
  }, [complete, resultCode]);

  async function submit(fields: ResetPasswordFields) {
    if (tokenState.status !== "ready") return;
    clearErrors();
    try {
      const result = await resetPassword({ token: tokenState.token, ...fields });
      if (!result.success) {
        let focused = false;
        for (const error of result.errors) {
          if (error.field === "password" || error.field === "confirmPassword") {
            setError(error.field, { type: "server", message: error.message }, { shouldFocus: !focused });
            focused = true;
          }
        }
        setError("root.server", { type: result.code, message: result.message });
        return;
      }
      reset(); setShowPassword(false); setShowConfirmation(false); setComplete(true);
    } catch {
      setError("root.server", { type: "NETWORK_ERROR", message: "Chưa thể xác nhận kết quả. Kiểm tra kết nối rồi thử lại." });
    }
  }

  if (complete) return (
    <div className="space-y-5">
      <div className="rounded-card border border-success/25 bg-success-soft p-5">
        <CheckCircle2 size={28} className="mb-3 text-success" aria-hidden="true" />
        <h2 ref={resultRef} tabIndex={-1} id="auth-reset-result" className="rounded font-heading text-2xl font-bold text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-dark">
          {preview ? "Đã hoàn tất bước thử đặt lại" : "Đã cập nhật mật khẩu"}
        </h2>
        <p role="status" className="mt-3 text-sm leading-6 text-text">{preview ? "Đây là dữ liệu mô phỏng. Chưa đổi mật khẩu hoặc thu hồi phiên thật." : "Hãy đăng nhập lại bằng mật khẩu mới của bạn."}</p>
      </div>
      <Link href="/login" className="flex min-h-12 items-center justify-center rounded-button bg-primary-dark px-5 py-3 text-sm font-bold text-white hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-dark focus-visible:ring-offset-2">Đến trang đăng nhập</Link>
    </div>
  );

  const linkFailed = ["INVALID_TOKEN", "TOKEN_EXPIRED"].includes(String(errors.root?.server?.type));
  if (tokenState.status !== "ready" || linkFailed) return (
    <section aria-labelledby="auth-reset-link-title" className="space-y-5">
      <div className="rounded-card border border-border bg-background p-5">
        <TriangleAlert size={26} className="mb-3 text-text-muted" aria-hidden="true" />
        <h2 id="auth-reset-link-title" ref={resultRef} tabIndex={-1} className="rounded font-heading text-2xl font-bold text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-dark">
          {errors.root?.server?.type === "TOKEN_EXPIRED" ? "Liên kết đã hết hạn" : tokenState.status === "missing" ? "Bạn cần liên kết đặt lại mật khẩu" : "Liên kết không còn hợp lệ"}
        </h2>
        <p role={linkFailed ? "alert" : undefined} className="mt-3 text-sm leading-6 text-text">
          {linkFailed ? errors.root?.server?.message : "Mở liên kết trong email khôi phục, hoặc yêu cầu liên kết mới để tiếp tục."}
        </p>
      </div>
      <Link href="/forgot-password" className="inline-flex min-h-11 items-center rounded font-bold text-primary-dark underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-dark">Yêu cầu liên kết mới</Link>
    </section>
  );

  const busy = disabled || isSubmitting;
  return (
    <form noValidate aria-label="Đặt lại mật khẩu PawHome" aria-busy={isSubmitting} className="space-y-5"
      onSubmit={(event) => {
        event.preventDefault();
        if (disabled || inFlight.current) return;
        inFlight.current = true;
        void handleSubmit(submit)(event).finally(() => { inFlight.current = false; });
      }} onChange={() => clearErrors("root")}>
      <div>
        <span className="mb-5 flex size-16 items-center justify-center rounded-[20px] bg-primary-soft text-primary-dark"><LockKeyhole size={30} aria-hidden="true" /></span>
        <h2 className="font-heading text-3xl font-extrabold leading-tight text-text sm:text-[38px]">Đặt lại mật khẩu</h2>
        <p className="mt-2 text-[15px] leading-6 text-text-muted">Chọn mật khẩu mới cho tài khoản của bạn.</p>
      </div>
      <div>
        <div className="relative">
          <Input {...register("password", { deps: ["confirmPassword"] })} id="auth-reset-password" label="Mật khẩu mới" type={showPassword ? "text" : "password"}
            autoComplete="new-password" required disabled={disabled} readOnly={isSubmitting} placeholder="Tạo mật khẩu mới"
            aria-describedby="auth-reset-password-hint" error={errors.password?.message} className="h-12 pl-11 pr-12 text-base" />
          <LockKeyhole size={18} className="pointer-events-none absolute left-4 top-[43px] text-text-muted" aria-hidden="true" />
          <button type="button" disabled={busy} aria-label={showPassword ? "Ẩn mật khẩu mới" : "Hiện mật khẩu mới"} aria-pressed={showPassword} aria-controls="auth-reset-password"
            onClick={() => setShowPassword((value) => !value)} className="absolute right-1 top-[30px] flex size-11 items-center justify-center rounded-input text-text-muted hover:text-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-dark disabled:opacity-50">
            {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
          </button>
        </div>
        <p id="auth-reset-password-hint" className="mt-2 text-xs leading-5 text-text-muted">Có chữ và số, dài 8–72 byte UTF-8. Chữ có dấu có thể chiếm nhiều byte.</p>
      </div>
      <div className="relative">
        <Input {...register("confirmPassword")} id="auth-reset-confirm-password" label="Xác nhận mật khẩu mới" type={showConfirmation ? "text" : "password"}
          autoComplete="new-password" required disabled={disabled} readOnly={isSubmitting} placeholder="Nhập lại mật khẩu mới"
          error={errors.confirmPassword?.message} className="h-12 pl-11 pr-12 text-base" />
        <LockKeyhole size={18} className="pointer-events-none absolute left-4 top-[43px] text-text-muted" aria-hidden="true" />
        <button type="button" disabled={busy} aria-label={showConfirmation ? "Ẩn mật khẩu xác nhận" : "Hiện mật khẩu xác nhận"} aria-pressed={showConfirmation} aria-controls="auth-reset-confirm-password"
          onClick={() => setShowConfirmation((value) => !value)} className="absolute right-1 top-[30px] flex size-11 items-center justify-center rounded-input text-text-muted hover:text-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-dark disabled:opacity-50">
          {showConfirmation ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
        </button>
      </div>
      {errors.root?.server?.message && <div role="alert" className="flex gap-2 rounded-input border border-danger/25 bg-secondary-soft/50 p-4 text-sm leading-6 text-text">
        <TriangleAlert size={18} className="mt-1 shrink-0 text-danger" aria-hidden="true" /><p>{errors.root.server.message}</p>
      </div>}
      <Button type="submit" data-testid="auth-reset-submit" isLoading={isSubmitting} disabled={disabled} className="min-h-12 w-full rounded-full bg-primary-dark hover:brightness-95">
        {!isSubmitting && <Check size={18} aria-hidden="true" />}
        {isSubmitting ? "Đang cập nhật…" : "Cập nhật mật khẩu"}
      </Button>
    </form>
  );
}
