"use client";

import { useState } from "react";
import Link from "next/link";
import { Info } from "lucide-react";
import { Select } from "@/components/ui";
import { registerScenarios, type RegisterScenario } from "@/mocks/auth.mock";
import { registerAccount as registerWithApi } from "@/services/authService";
import type { ApiResult, RegisterData, RegisterInput } from "@/types/auth";
import { RegisterForm } from "./RegisterForm";

export function RegisterPreview({ enabled }: { enabled: boolean }) {
  const [useMock, setUseMock] = useState(false);
  const [scenario, setScenario] = useState<RegisterScenario>("success");
  const [previewBusy, setPreviewBusy] = useState(false);
  const mockMode = enabled && useMock;

  async function registerAccount(input: RegisterInput): Promise<ApiResult<RegisterData>> {
    setPreviewBusy(true);
    try {
      if (!mockMode) return await registerWithApi(input);
      const { mockRegister } = await import("@/services/authMockService");
      return await mockRegister(input, scenario);
    } finally {
      setPreviewBusy(false);
    }
  }

  return (
    <>
      <div className="mb-7">
        <h1 className="font-heading text-4xl font-extrabold leading-tight text-text sm:text-[42px]">Tạo tài khoản</h1>
        <p className="mt-3 text-sm leading-6 text-text-muted">Đã có tài khoản? <Link href="/login" className="font-bold text-primary-dark hover:underline">Đăng nhập</Link></p>
      </div>
      <RegisterForm key={String(mockMode)} registerAccount={registerAccount} preview={mockMode} />

      {enabled && <details className="mt-8 rounded-card border border-dashed border-border bg-background p-4 text-sm">
        <summary className="cursor-pointer rounded font-semibold text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-dark">
          Kiểm thử giao diện · chỉ môi trường phát triển
        </summary>
        <p className="my-3 flex gap-2 text-xs leading-5 text-text-muted">
          <Info size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
          Mặc định biểu mẫu dùng API thật. Chỉ bật chế độ thử bên dưới để dùng dữ liệu mô phỏng, không tạo tài khoản hoặc gửi email.
        </p>
        <label className="mb-4 flex cursor-pointer items-center gap-2 text-sm text-text">
          <input type="checkbox" checked={useMock} disabled={previewBusy} onChange={(event) => setUseMock(event.target.checked)}
            className="size-4 accent-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-dark" />
          Dùng dữ liệu mô phỏng
        </label>
        <Select label="Kết quả mô phỏng" id="auth-register-scenario" value={scenario} disabled={previewBusy || !useMock}
          options={registerScenarios.map(({ value, label }) => ({ value, label }))}
          onChange={(event) => {
            const selected = registerScenarios.find((item) => item.value === event.target.value);
            if (selected) setScenario(selected.value);
          }} />
      </details>}
    </>
  );
}
