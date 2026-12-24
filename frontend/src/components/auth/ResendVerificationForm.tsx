"use client";

import type { ResendVerificationAction } from "@/types/auth";
import { EmailLinkRequestForm } from "./EmailLinkRequestForm";

interface ResendVerificationFormProps {
  resendVerification: ResendVerificationAction;
  preview?: boolean;
  disabled?: boolean;
}

export function ResendVerificationForm({ resendVerification, preview = false, disabled = false }: ResendVerificationFormProps) {
  return (
    <section aria-labelledby="auth-resend-title" className="mt-7 border-t border-border pt-7">
      <h2 id="auth-resend-title" className="font-heading text-2xl font-bold text-text">Cần một liên kết mới?</h2>
      <p className="mb-5 mt-2 text-sm leading-6 text-text-muted">Nhập email đã dùng đăng ký. Hãy kiểm tra cả hộp thư rác trước khi yêu cầu lại.</p>
      <EmailLinkRequestForm purpose="verification" requestLink={resendVerification} preview={preview} disabled={disabled} />
    </section>
  );
}
