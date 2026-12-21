import type { Metadata } from "next";
import { RegisterPreview } from "@/components/auth/RegisterPreview";

export const metadata: Metadata = {
  title: "Đăng ký | PawHome",
  description: "Tham gia PawHome để cùng tìm thú cưng thất lạc, tìm chủ và kết nối nhận nuôi.",
};

export default function RegisterPage() {
  return <RegisterPreview enabled={process.env.NODE_ENV === "development"} />;
}
