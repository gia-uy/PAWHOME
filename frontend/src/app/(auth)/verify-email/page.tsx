import { Suspense } from "react";
import type { Metadata } from "next";
import { LoadingSpinner } from "@/components/ui";
import { VerifyEmailPreview } from "@/components/auth/VerifyEmailPreview";

export const metadata: Metadata = {
  title: "Xác minh email | PawHome",
  description: "Xác minh địa chỉ email trước khi đăng nhập PawHome.",
  robots: { index: false, follow: false, noarchive: true },
  referrer: "no-referrer",
};

export default function VerifyEmailPage() {
  return (
    <>
      <h1 className="sr-only">Xác minh email PawHome</h1>
      <Suspense fallback={<LoadingSpinner label="Đang chuẩn bị trang xác minh…" />}>
        <VerifyEmailPreview enabled={process.env.NODE_ENV === "development"} />
      </Suspense>
    </>
  );
}
