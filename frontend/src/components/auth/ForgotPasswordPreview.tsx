"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Info, Mail } from "lucide-react";
import { Select } from "@/components/ui";
import { forgotPasswordScenarios, type ForgotPasswordScenario } from "@/mocks/auth.mock";
import type { ApiResult, ForgotPasswordInput } from "@/types/auth";
import { EmailLinkRequestForm } from "./EmailLinkRequestForm";
import { requestPasswordReset } from "@/services/authService";

export function ForgotPasswordPreview({ enabled }: { enabled: boolean }) {
  const [scenario, setScenario] = useState<ForgotPasswordScenario>("success");
  const [pending, setPending] = useState(false);
  const [useMock, setUseMock] = useState(false);

  async function requestLink(input: ForgotPasswordInput): Promise<ApiResult<null>> {
    if (!useMock) return requestPasswordReset(input);
    setPending(true);
    try {
      const { mockForgotPassword } = await import("@/services/authMockService");
      return await mockForgotPassword(input, scenario);
    } finally { setPending(false); }
  }

  return (
    <>
      <Link href="/login" className="mb-5 inline-flex min-h-11 items-center gap-1.5 rounded text-sm font-semibold text-text hover:text-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-dark"><ArrowLeft size={16} aria-hidden="true" />Quay lại đăng nhập</Link>
      <div className="mb-6">
        <span className="mb-5 flex size-16 items-center justify-center rounded-[20px] bg-primary-soft text-primary-dark"><Mail size={30} aria-hidden="true" /></span>
        <h1 className="font-heading text-3xl font-extrabold leading-tight text-text sm:text-[38px]">Quên mật khẩu?</h1>
        <p className="mt-2 text-[15px] leading-6 text-text-muted">Nhập email bạn đã dùng để đăng ký tài khoản.</p>
      </div>
      <EmailLinkRequestForm purpose="password-reset" requestLink={requestLink} preview={useMock} />
      <p className="mt-4 text-xs leading-5 text-text-muted">Liên kết đặt lại có hiệu lực trong 15 phút và chỉ dùng một lần.</p>

      {enabled && <details className="mt-8 rounded-card border border-dashed border-border bg-background p-4 text-sm">
        <summary className="cursor-pointer rounded font-semibold text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-dark">Kiểm thử giao diện · chỉ môi trường phát triển</summary>
        <p className="my-3 flex gap-2 text-xs leading-5 text-text-muted"><Info size={15} className="mt-0.5 shrink-0" aria-hidden="true" />Mặc định dùng API thật. Chỉ bật mô phỏng để thử giao diện, không gửi email.</p>
        <label className="mb-3 flex items-center gap-2 text-sm text-text"><input type="checkbox" checked={useMock} onChange={(event) => setUseMock(event.target.checked)} /> Dùng dữ liệu mô phỏng</label>
        <Select label="Kết quả mô phỏng" id="auth-forgot-scenario" value={scenario} disabled={pending}
          options={forgotPasswordScenarios.map(({ value, label }) => ({ value, label }))}
          onChange={(event) => {
            const selected = forgotPasswordScenarios.find((item) => item.value === event.target.value);
            if (selected) setScenario(selected.value);
          }} />
      </details>}
    </>
  );
}
