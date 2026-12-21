import { AuthenticatedMainLayout } from "@/components/auth/AuthenticatedMainLayout";
import { ChangePasswordForm } from "@/components/auth/ChangePasswordForm";
import { ProfileForm } from "@/components/remaining/ProfileForm";

export default function Page() {
  return <AuthenticatedMainLayout><div className="mx-auto w-full max-w-3xl space-y-5 px-4 py-10 sm:px-6">
    <div><h1 className="font-heading text-3xl font-bold">Tài khoản của tôi</h1>
      <p className="mt-2 text-text-muted">Quản lý thông tin và bảo mật tài khoản.</p></div>
    <ProfileForm />
    <ChangePasswordForm />
  </div></AuthenticatedMainLayout>;
}
