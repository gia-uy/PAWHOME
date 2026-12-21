import { Suspense } from "react";
import type { Metadata } from "next";
import { LoadingSpinner } from "@/components/ui";
import { ResetPasswordPreview } from "@/components/auth/ResetPasswordPreview";

export const metadata: Metadata = {
  title: "Đặt lại mật khẩu | PawHome",
  description: "Tạo mật khẩu mới cho tài khoản PawHome của bạn.",
  robots: { index: false, follow: false, noarchive: true },
  referrer: "no-referrer",
};

export default function ResetPasswordPage() {
  return (
    <>
      <h1 className="sr-only">Đặt lại mật khẩu PawHome</h1>
      <Suspense fallback={<LoadingSpinner label="Đang chuẩn bị trang đặt lại mật khẩu…" />}>
        <ResetPasswordPreview enabled={process.env.NODE_ENV === "development"} />
      </Suspense>
    </>
  );
}
