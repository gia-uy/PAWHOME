import type { Metadata } from "next";
import { ForgotPasswordPreview } from "@/components/auth/ForgotPasswordPreview";

export const metadata: Metadata = {
  title: "Quên mật khẩu | PawHome",
  description: "Yêu cầu liên kết đặt lại mật khẩu tài khoản PawHome.",
};

export default function ForgotPasswordPage() {
  return <ForgotPasswordPreview enabled={process.env.NODE_ENV === "development"} />;
}
