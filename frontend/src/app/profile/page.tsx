import ProfilePreview from "@/components/remaining/ProfilePreview";
import { AuthenticatedMainLayout } from "@/components/auth/AuthenticatedMainLayout";
import { ChangePasswordForm } from "@/components/auth/ChangePasswordForm";

export default function Page() {
  if (process.env.NODE_ENV !== "production") return <ProfilePreview />;
  return <AuthenticatedMainLayout><div className="mx-auto w-full max-w-3xl space-y-5 px-4 py-10 sm:px-6">
    <div><h1 className="font-heading text-3xl font-bold">Tài khoản của tôi</h1>
      <p className="mt-2 text-text-muted">Thông tin hồ sơ đang được kết nối với dịch vụ.</p></div>
    <ChangePasswordForm />
  </div></AuthenticatedMainLayout>;
}
