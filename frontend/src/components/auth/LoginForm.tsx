"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { ArrowRight, CheckCircle2, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck, TriangleAlert } from "lucide-react";
import { Button, Input } from "@/components/ui";
import { loginResolver } from "@/schemas/auth.schema";
import type { AuthData, LoginAction, LoginInput } from "@/types/auth";

interface LoginFormProps {
  login: LoginAction;
  onAuthenticated?: (data: AuthData) => void | Promise<void>;
  disabled?: boolean;
}

export function LoginForm({ login, onAuthenticated, disabled = false }: LoginFormProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [previewSuccess, setPreviewSuccess] = useState(false);
  const inFlight = useRef(false);
  const {
    register, handleSubmit, setError, clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: loginResolver,
    defaultValues: { email: "", password: "" },
    mode: "onSubmit",
    reValidateMode: "onChange",
  });
  const busy = disabled || isSubmitting;

  async function submit(input: LoginInput) {
    clearErrors();
    setPreviewSuccess(false);
    try {
      const result = await login(input);
      if (!result.success) {
        let focused = false;
        for (const error of result.errors) {
          if (error.field === "email" || error.field === "password") {
            setError(error.field, { type: "server", message: error.message }, { shouldFocus: !focused });
            focused = true;
          }
        }
        setError("root.server", { type: result.code, message: result.message });
        return;
      }
      if (onAuthenticated) await onAuthenticated(result.data);
      else setPreviewSuccess(true);
    } catch {
      setError("root.server", { type: "NETWORK_ERROR", message: "Không thể hoàn tất yêu cầu. Vui lòng thử lại." });
    }
  }

  return (
    <form noValidate onSubmit={(event) => {
      event.preventDefault();
      if (disabled || inFlight.current) return;
      inFlight.current = true;
      void handleSubmit(submit)(event).finally(() => { inFlight.current = false; });
    }} className="space-y-5" aria-label="Đăng nhập PawHome" aria-busy={isSubmitting}
      onChange={() => { clearErrors("root"); setPreviewSuccess(false); }}>
      <div className="relative">
        <Input {...register("email")} id="auth-login-email" label="Email" type="email" autoComplete="email" inputMode="email"
          autoCapitalize="none" spellCheck={false} maxLength={254} required disabled={disabled} readOnly={isSubmitting}
          placeholder="ban@example.com" error={errors.email?.message} className="h-12 pl-11 text-base" />
        <Mail size={18} className="pointer-events-none absolute left-4 top-[43px] text-text-muted" aria-hidden="true" />
      </div>

      <div className="relative">
        <Input {...register("password")} id="auth-login-password" label="Mật khẩu" type={showPassword ? "text" : "password"}
          autoComplete="current-password" required disabled={disabled} readOnly={isSubmitting} placeholder="Nhập mật khẩu của bạn"
          error={errors.password?.message} className="h-12 px-11 text-base" />
        <LockKeyhole size={18} className="pointer-events-none absolute left-4 top-[43px] text-text-muted" aria-hidden="true" />
        <button type="button" aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"} aria-pressed={showPassword}
          aria-controls="auth-login-password" disabled={busy} onClick={() => setShowPassword((visible) => !visible)}
          className="absolute right-1 top-[30px] flex size-11 items-center justify-center rounded-input text-text-muted hover:text-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-dark disabled:opacity-50">
          {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
        </button>
      </div>

      <div className="flex justify-end">
        <Link href="/forgot-password" className="rounded text-sm font-bold text-primary-dark underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-dark">
          Quên mật khẩu?
        </Link>
      </div>

      {errors.root?.server?.message && (
        <div role="alert" className="flex gap-3 rounded-input border border-danger/25 bg-secondary-soft/50 p-4 text-sm leading-6 text-text">
          <TriangleAlert size={19} className="mt-0.5 shrink-0 text-danger" aria-hidden="true" />
          <div>
            <p>{errors.root.server.message}</p>
            {errors.root.server.type === "EMAIL_NOT_VERIFIED" && <Link href="/verify-email"
              className="mt-2 inline-flex rounded font-bold text-primary-dark underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-dark">
              Yêu cầu liên kết xác minh mới
            </Link>}
          </div>
        </div>
      )}
      {previewSuccess && (
        <div role="status" className="flex gap-3 rounded-input border border-success/25 bg-success-soft p-4 text-sm leading-6 text-text">
          <CheckCircle2 size={19} className="mt-0.5 shrink-0 text-success" aria-hidden="true" />
          <p><strong>Đã hoàn tất bước thử giao diện.</strong> Tài khoản chưa được đăng nhập; không có phiên được tạo.</p>
        </div>
      )}

      <Button type="submit" isLoading={isSubmitting} disabled={disabled} data-testid="auth-login-submit"
        className="min-h-12 w-full bg-primary-dark text-base hover:brightness-95">
        {isSubmitting ? "Đang đăng nhập…" : "Đăng nhập"}
        {!isSubmitting && <ArrowRight size={19} aria-hidden="true" />}
      </Button>
      <div className="flex items-center gap-3 text-xs text-text-muted"><span className="h-px flex-1 bg-border" /><span>hoặc</span><span className="h-px flex-1 bg-border" /></div>
      <Link href="/register" className="flex min-h-12 w-full items-center justify-center rounded-button border border-border bg-white px-5 text-sm font-bold text-text hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-dark focus-visible:ring-offset-2">Tạo tài khoản mới</Link>
      <p className="flex items-start gap-2 rounded-input bg-background p-3 text-xs leading-5 text-text-muted"><ShieldCheck size={16} className="mt-0.5 shrink-0" aria-hidden="true" /> Tài khoản Admin đăng nhập bằng cùng biểu mẫu và được chuyển đến trang quản trị.</p>
    </form>
  );
}
