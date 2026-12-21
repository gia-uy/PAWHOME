"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Info } from "lucide-react";
import { Select } from "@/components/ui";
import { loginScenarios, type LoginScenario } from "@/mocks/auth.mock";
import { LoginForm } from "./LoginForm";
import type { ApiResult, AuthData, LoginInput } from "@/types/auth";
import { useAuth } from "@/context/AuthContext";

export function LoginPreview({ mockEnabled }: { mockEnabled: boolean }) {
  const auth = useAuth();
  const router = useRouter();
  const [scenario, setScenario] = useState<LoginScenario>("success");
  const [previewBusy, setPreviewBusy] = useState(false);
  const [useMock, setUseMock] = useState(false);

  async function login(input: LoginInput): Promise<ApiResult<AuthData>> {
    if (!useMock) return auth.login(input);
    setPreviewBusy(true);
    try {
      const { mockLogin } = await import("@/services/authMockService");
      return await mockLogin(input, scenario);
    } finally {
      setPreviewBusy(false);
    }
  }

  function onAuthenticated(data: AuthData) {
    if (useMock) return;
    const requested = new URLSearchParams(window.location.search).get("returnTo");
    const safePath = requested && requested.startsWith("/") && !requested.startsWith("//") && !requested.includes("\\") ? requested : null;
    router.replace(safePath ?? (data.user.role === "admin" ? "/admin/users" : "/"));
  }

  return (
    <>
      <div className="mb-7">
        <h1 className="font-heading text-4xl font-extrabold leading-tight text-text sm:text-[42px]">Đăng nhập</h1>
        <p className="mt-3 text-sm leading-6 text-text-muted">Chưa có tài khoản? Đăng ký miễn phí trong 1 phút.</p>
      </div>

      <LoginForm login={login} onAuthenticated={useMock ? undefined : onAuthenticated} />

      {mockEnabled && (
        <details className="mt-8 rounded-card border border-dashed border-border bg-background p-4 text-sm">
          <summary className="cursor-pointer rounded font-semibold text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-dark">
            Kiểm thử giao diện · chỉ môi trường phát triển
          </summary>
          <p className="my-3 flex gap-2 text-xs leading-5 text-text-muted">
            <Info size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
            Dữ liệu mô phỏng, không tạo phiên. Dùng email demo@example.com và mật khẩu thử bất kỳ; không nhập mật khẩu thật.
          </p>
          <label className="flex items-center gap-2 text-sm text-text"><input type="checkbox" checked={useMock} onChange={(event) => setUseMock(event.target.checked)} /> Dùng dữ liệu mô phỏng</label>
          <Select label="Kết quả mô phỏng" id="auth-login-scenario" value={scenario} disabled={previewBusy}
            options={loginScenarios.map(({ value, label }) => ({ value, label }))}
            onChange={(event) => {
              const selected = loginScenarios.find((item) => item.value === event.target.value);
              if (selected) setScenario(selected.value);
            }} />
        </details>
      )}
    </>
  );
}
