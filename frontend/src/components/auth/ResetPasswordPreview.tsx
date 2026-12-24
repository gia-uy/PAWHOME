"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Clock3, Info } from "lucide-react";
import { Select } from "@/components/ui";
import { parseAuthLinkToken } from "@/lib/auth-verification";
import { mockResetPasswordToken, resetPasswordScenarios, type ResetPasswordScenario } from "@/mocks/auth.mock";
import type { ApiResult, ResetPasswordInput } from "@/types/auth";
import { ResetPasswordForm } from "./ResetPasswordForm";
import { resetPassword as resetWithApi } from "@/services/authService";

export function ResetPasswordPreview({ enabled }: { enabled: boolean }) {
  const searchParams = useSearchParams();
  const urlToken = parseAuthLinkToken(searchParams.getAll("token"));
  const [useFixture, setUseFixture] = useState(false);
  const [scenario, setScenario] = useState<ResetPasswordScenario>("success");
  const [pending, setPending] = useState(false);
  const inFlight = useRef(false);
  const [linkIdentity, setLinkIdentity] = useState({ token: urlToken.token, status: urlToken.status, revision: 0 });
  // Reset the child form on a different link, without putting token values in DOM keys.
  if (linkIdentity.token !== urlToken.token || linkIdentity.status !== urlToken.status) {
    setLinkIdentity({ token: urlToken.token, status: urlToken.status, revision: linkIdentity.revision + 1 });
  }
  const fixtureEnabled = enabled && useFixture;
  const tokenState = fixtureEnabled ? parseAuthLinkToken([mockResetPasswordToken]) : urlToken;

  async function resetPassword(input: ResetPasswordInput): Promise<ApiResult<null>> {
    if (!fixtureEnabled) return resetWithApi(input);
    if (input.token !== mockResetPasswordToken) return { success: false, data: null, code: "INVALID_TOKEN", message: "Liên kết thử không hợp lệ.", errors: [] };
    if (inFlight.current) return { success: false, data: null, code: "CONFLICT", message: "Vui lòng chờ yêu cầu hiện tại hoàn tất.", errors: [] };
    inFlight.current = true;
    setPending(true);
    try {
      const { mockResetPassword } = await import("@/services/authMockService");
      return await mockResetPassword(input, scenario);
    } finally { inFlight.current = false; setPending(false); }
  }

  return (
    <>
      <ResetPasswordForm key={`${linkIdentity.revision}:${fixtureEnabled}:${scenario}`} tokenState={tokenState}
        resetPassword={resetPassword} preview={fixtureEnabled} />
      <p className="mt-5 flex items-center gap-2 rounded-[14px] bg-cream px-4 py-3 text-[13px] leading-5 text-text"><Clock3 size={18} className="shrink-0" aria-hidden="true" />Liên kết chỉ dùng một lần và hết hạn sau 15 phút kể từ khi được cấp.</p>
      <Link href="/login" className="mt-3 inline-flex min-h-11 items-center rounded text-sm font-bold text-primary-dark underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-dark">Quay lại đăng nhập</Link>

      {enabled && <details className="mt-8 rounded-card border border-dashed border-border bg-background p-4 text-sm">
        <summary className="cursor-pointer rounded font-semibold text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-dark">Kiểm thử giao diện · chỉ môi trường phát triển</summary>
        <p className="my-3 flex gap-2 text-xs leading-5 text-text-muted"><Info size={15} className="mt-0.5 shrink-0" aria-hidden="true" />Chỉ dùng mật khẩu thử. Không đổi mật khẩu, thu hồi phiên hoặc sử dụng token thật trong URL.</p>
        <label className="mb-4 flex cursor-pointer items-start gap-2 text-sm leading-6 text-text">
          <input id="auth-reset-use-fixture" type="checkbox" checked={useFixture} disabled={pending}
            className="mt-1 size-4 shrink-0 accent-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-dark"
            onChange={(event) => setUseFixture(event.target.checked)} />
          Dùng liên kết thử, không dùng token từ URL
        </label>
        <Select label="Kết quả đặt lại mô phỏng" id="auth-reset-scenario" value={scenario} disabled={pending}
          options={resetPasswordScenarios.map(({ value, label }) => ({ value, label }))}
          onChange={(event) => {
            const selected = resetPasswordScenarios.find((item) => item.value === event.target.value);
            if (selected) setScenario(selected.value);
          }} />
      </details>}
    </>
  );
}
