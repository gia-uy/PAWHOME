"use client";

import Link from "next/link";
import { Bookmark, FileText, MessageCircle, ShieldCheck, UserRound } from "lucide-react";
import { AuthenticatedMainLayout } from "@/components/auth/AuthenticatedMainLayout";
import { ChangePasswordForm } from "@/components/auth/ChangePasswordForm";
import { ProfileForm } from "@/components/remaining/ProfileForm";
import { Avatar } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import styles from "@/components/remaining/ProfilePreview.module.css";

export default function Page() {
  const { user } = useAuth();

  return <AuthenticatedMainLayout><div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6">
    <div className={styles.layout}>
      <aside aria-label="Tài khoản và điều hướng" className="min-w-0 rounded-card border border-border bg-white p-6 md:sticky md:top-6">
        <div className="flex flex-col items-center pb-5 text-center">
          <div className="rounded-full bg-accent p-2"><Avatar name={user?.name ?? "Người dùng"} src={user?.avatarUrl ?? null} size="lg" /></div>
          <h2 className="mt-3 break-words font-heading text-xl font-bold">{user?.name ?? "Hồ sơ của bạn"}</h2>
          {user && <p className="mt-1 max-w-full break-all text-sm text-text-muted">{user.email}</p>}
        </div>
        <nav className="space-y-1 border-t border-border pt-5" aria-label="Mục hồ sơ">
          <a href="#thong-tin" className="flex items-center gap-3 rounded-button bg-primary-dark px-4 py-3 font-bold text-white"><UserRound size={18} aria-hidden="true" /> Thông tin cá nhân</a>
          <Link href="/my-posts" className="flex items-center gap-3 rounded-button px-4 py-3 hover:bg-primary-soft"><FileText size={18} aria-hidden="true" /> Bài đăng của tôi</Link>
          <Link href="/saved" className="flex items-center gap-3 rounded-button px-4 py-3 hover:bg-primary-soft"><Bookmark size={18} aria-hidden="true" /> Bài viết đã lưu</Link>
          <Link href="/messages" className="flex items-center gap-3 rounded-button px-4 py-3 hover:bg-primary-soft"><MessageCircle size={18} aria-hidden="true" /> Tin nhắn</Link>
          <a href="#bao-mat" className="flex items-center gap-3 rounded-button px-4 py-3 hover:bg-primary-soft"><ShieldCheck size={18} aria-hidden="true" /> Đổi mật khẩu</a>
        </nav>
      </aside>
      <div className={styles.content}>
        <div><h1 className="font-heading text-3xl font-bold">Thông tin cá nhân</h1><p className="mt-1 text-sm text-text-muted">Cập nhật hồ sơ và bảo mật tài khoản.</p></div>
        <ProfileForm />
        <ChangePasswordForm />
      </div>
    </div>
  </div></AuthenticatedMainLayout>;
}
