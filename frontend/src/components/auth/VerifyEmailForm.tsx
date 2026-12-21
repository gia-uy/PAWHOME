"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, Clock3, LockKeyhole, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui";
import type { VerificationTokenState } from "@/lib/auth-verification";
import type { ApiResult, VerifyEmailAction, VerifyEmailData } from "@/types/auth";

interface VerifyEmailFormProps {
  tokenState: VerificationTokenState;
  verifyEmail: VerifyEmailAction;
  preview?: boolean;
  disabled?: boolean;
}

export function VerifyEmailForm({ tokenState, verifyEmail, preview = false, disabled = false }: VerifyEmailFormProps) {
  const [result, setResult] = useState<ApiResult<VerifyEmailData> | null>(null);
  const [pending, setPending] = useState(false);
  const inFlight = useRef(false);
  const resultRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (result) resultRef.current?.focus();
  }, [result]);

  async function submit() {
    if (disabled || inFlight.current || tokenState.status !== "ready" || result?.success) return;
    inFlight.current = true;
    setPending(true);
    setResult(null);
    try {
      setResult(await verifyEmail({ token: tokenState.token }));
    } catch {
      setResult({ success: false, data: null, code: "NETWORK_ERROR", message: "Chưa thể xác nhận kết quả. Kiểm tra kết nối rồi thử lại.", errors: [] });
    } finally {
      setPending(false);
      inFlight.current = false;
    }
  }

  const linkError = result && !result.success && ["TOKEN_EXPIRED", "INVALID_TOKEN"].includes(result.code);

  return (
    <section aria-labelledby="auth-verify-title" aria-busy={pending} className="space-y-5">
      {result ? (
        <div>
          <div className={`mb-5 flex size-16 items-center justify-center rounded-[20px] ${result.success ? "bg-success-soft" : "bg-secondary-soft"}`}>
            {result.success ? <LockKeyhole size={30} className="text-primary-dark" aria-hidden="true" />
              : <TriangleAlert size={30} className="text-danger" aria-hidden="true" />}
          </div>
          <h2 id="auth-verify-title" ref={resultRef} tabIndex={-1} className="rounded font-heading text-3xl font-extrabold leading-tight text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-dark sm:text-[38px]">
            {result.success ? (preview ? "Đã hoàn tất bước thử xác minh" : "Email đã được xác minh")
              : result.code === "TOKEN_EXPIRED" ? "Liên kết đã hết hạn"
              : result.code === "INVALID_TOKEN" ? "Liên kết không còn hợp lệ" : "Chưa thể xác nhận kết quả"}
          </h2>
          <p role={result.success ? "status" : "alert"} className="mt-2 text-[15px] leading-6 text-text-muted">
            {result.success ? (preview ? "Đây là dữ liệu mô phỏng. Chưa xác minh tài khoản thật và chưa tạo phiên đăng nhập."
              : "Bạn có thể đăng nhập để bắt đầu kết nối cùng cộng đồng PawHome.") : result.message}
          </p>
        </div>
      ) : tokenState.status !== "ready" ? (
        <div>
          <div className="mb-5 flex size-16 items-center justify-center rounded-[20px] bg-secondary-soft"><LockKeyhole size={30} className="text-primary-dark" aria-hidden="true" /></div>
          <h2 id="auth-verify-title" className="font-heading text-3xl font-extrabold leading-tight text-text sm:text-[38px]">
            {tokenState.status === "missing" ? "Bạn cần liên kết xác minh" : "Liên kết chưa hợp lệ"}
          </h2>
          <p className="mt-2 text-[15px] leading-6 text-text-muted">Mở liên kết trong email đăng ký, hoặc nhập email bên dưới để yêu cầu liên kết mới.</p>
        </div>
      ) : (
        <div>
          <div className="mb-5 flex size-16 items-center justify-center rounded-[20px] bg-success-soft"><LockKeyhole size={30} className="text-primary-dark" aria-hidden="true" /></div>
          <h2 id="auth-verify-title" className="font-heading text-3xl font-extrabold leading-tight text-text sm:text-[38px]">Sẵn sàng xác minh email</h2>
          <p className="mt-2 text-[15px] leading-6 text-text-muted">Bấm nút bên dưới để xác nhận email của bạn. Chỉ mở trang này sẽ không xác minh tài khoản.</p>
        </div>
      )}

      {result?.success && <Link href="/login" className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary-dark px-6 py-3 text-base font-bold text-white hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-dark focus-visible:ring-offset-2"><Check size={18} aria-hidden="true" />Đến trang đăng nhập</Link>}
      {!result?.success && tokenState.status === "ready" && !linkError && (
        <Button type="button" onClick={() => { void submit(); }} disabled={disabled} isLoading={pending}
          data-testid="auth-verify-submit" className="min-h-12 w-full rounded-full bg-primary-dark text-base hover:brightness-95">
          {pending ? "Đang xác minh…" : result ? "Thử xác minh lại" : "Xác minh email"}
        </Button>
      )}
      {result?.success && (
        <p className="flex gap-2 rounded-input bg-cream px-4 py-3 text-xs leading-5 text-text">
          <Clock3 size={16} className="mt-0.5 shrink-0" aria-hidden="true" /> Liên kết xác minh có hiệu lực trong 24 giờ và chỉ dùng một lần.
        </p>
      )}
      {!result?.success && <Link href="/login" className="inline-flex min-h-11 items-center rounded text-sm font-bold text-primary-dark underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-dark">Quay lại đăng nhập</Link>}
    </section>
  );
}
