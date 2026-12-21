import type { Metadata } from "next";
import { LoginPreview } from "@/components/auth/LoginPreview";

export const metadata: Metadata = {
  title: "Đăng nhập | PawHome",
  description: "Đăng nhập PawHome để lưu bài viết và kết nối cùng cộng đồng yêu thú cưng.",
};

export default function LoginPage() {
  return <LoginPreview mockEnabled={process.env.NODE_ENV === "development"} />;
}
