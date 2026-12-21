"use client";

import { useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Info } from "lucide-react";
import { Select } from "@/components/ui";
import { parseVerificationToken } from "@/lib/auth-verification";
import { mockVerificationToken, verificationScenarios, resendVerificationScenarios,
  type VerificationScenario, type ResendVerificationScenario } from "@/mocks/auth.mock";
import { resendVerification as resendWithApi, verifyEmail as verifyWithApi } from "@/services/authService";
import type { ApiResult, VerifyEmailData, VerifyEmailInput, ResendVerificationInput } from "@/types/auth";
import { VerifyEmailForm } from "./VerifyEmailForm";
import { ResendVerificationForm } from "./ResendVerificationForm";

export function VerifyEmailPreview({ enabled }: { enabled: boolean }) {
  const searchParams = useSearchParams();
  const [useFixture, setUseFixture] = useState(false);
  const [verifyScenario, setVerifyScenario] = useState<VerificationScenario>("success");
  const [resendScenario, setResendScenario] = useState<ResendVerificationScenario>("success");
  const [operation, setOperation] = useState<"verify" | "resend" | null>(null);
  const [verified, setVerified] = useState(false);
  const operationRef = useRef(false);
  const fixtureEnabled = enabled && useFixture;
  const tokenState = parseVerificationToken(fixtureEnabled ? [mockVerificationToken] : searchParams.getAll("token"));

  async function runOperation<T>(kind: "verify" | "resend", action: () => Promise<ApiResult<T>>): Promise<ApiResult<T>> {
    if (operationRef.current) return { success: false, data: null, code: "CONFLICT", message: "Vui lòng chờ yêu cầu hiện tại hoàn tất.", errors: [] };
    operationRef.current = true;
    setOperation(kind);
    try { return await action(); }
    finally { operationRef.current = false; setOperation(null); }
  }

  async function verifyEmail(input: VerifyEmailInput): Promise<ApiResult<VerifyEmailData>> {
    const result = await runOperation("verify", async () => {
      if (fixtureEnabled && input.token === mockVerificationToken) {
        const { mockVerifyEmail } = await import("@/services/authMockService");
        return mockVerifyEmail(input, verifyScenario);
      }
      return verifyWithApi(input);
    });
    if (result.success) setVerified(true);
    return result;
  }

  async function resendVerification(input: ResendVerificationInput): Promise<ApiResult<null>> {
    return runOperation("resend", async () => {
      if (fixtureEnabled) {
        const { mockResendVerification } = await import("@/services/authMockService");
        return mockResendVerification(input, resendScenario);
      }
      return resendWithApi(input);
    });
  }

  return (
    <>
      <VerifyEmailForm key={`${fixtureEnabled}:${verifyScenario}`} tokenState={tokenState} verifyEmail={verifyEmail}
        disabled={operation === "resend"} preview={fixtureEnabled} />
      {!verified && <ResendVerificationForm resendVerification={resendVerification} preview={fixtureEnabled} disabled={operation === "verify"} />}

      {enabled && <details className="mt-8 rounded-card border border-dashed border-border bg-background p-4 text-sm">
        <summary className="cursor-pointer rounded font-semibold text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-dark">
          Kiểm thử giao diện · chỉ môi trường phát triển
        </summary>
        <p className="my-3 flex gap-2 text-xs leading-5 text-text-muted">
          <Info size={15} className="mt-0.5 shrink-0" aria-hidden="true" /> Mặc định trang dùng API thật khi bạn xác nhận. Chỉ bật liên kết thử để dùng dữ liệu mô phỏng, không gửi email hoặc xác minh tài khoản thật.
        </p>
        <label className="mb-4 flex cursor-pointer items-start gap-2 text-sm leading-6 text-text">
          <input id="auth-verify-use-fixture" type="checkbox" checked={useFixture} disabled={operation !== null}
            className="mt-1 size-4 shrink-0 accent-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-dark"
            onChange={(event) => { setUseFixture(event.target.checked); setVerified(false); }} />
          Dùng liên kết thử, không dùng token từ URL
        </label>
        <div className="space-y-4">
          <Select label="Kết quả xác minh mô phỏng" id="auth-verify-scenario" value={verifyScenario} disabled={operation !== null}
            options={verificationScenarios.map(({ value, label }) => ({ value, label }))}
            onChange={(event) => {
              const selected = verificationScenarios.find((item) => item.value === event.target.value);
              if (selected) { setVerifyScenario(selected.value); setVerified(false); }
            }} />
          <Select label="Kết quả gửi lại mô phỏng" id="auth-resend-scenario" value={resendScenario} disabled={operation !== null}
            options={resendVerificationScenarios.map(({ value, label }) => ({ value, label }))}
            onChange={(event) => {
              const selected = resendVerificationScenarios.find((item) => item.value === event.target.value);
              if (selected) setResendScenario(selected.value);
            }} />
        </div>
      </details>}
    </>
  );
}
