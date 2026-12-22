import Image from "next/image";
import Link from "next/link";
import { FileText, Flag, Home, LogOut, MessageCircle, Users } from "lucide-react";
import styles from "./AdminUsersFigma.module.css";

export default function AdminSidebar({
  active,
  onLogout,
}: {
  active: "users" | "posts" | "comments" | "reports";
  onLogout: () => void;
}) {
  const links = [
    { href: "/admin/users", label: "Tài khoản", key: "users", icon: Users },
    { href: "/admin/posts", label: "Bài đăng", key: "posts", icon: FileText },
    { href: "/admin/comments", label: "Bình luận", key: "comments", icon: MessageCircle },
    { href: "/admin/reports", label: "Báo cáo vi phạm", key: "reports", icon: Flag },
  ];
  return <aside className={styles.sidebar} aria-label="Điều hướng quản trị">
    <Link href="/" className="mb-6 block"><Image src="/images/logo/logo-white.svg" alt="PawHome" width={180} height={48} unoptimized /></Link>
    <span className="mb-5 inline-flex rounded-full bg-primary-dark px-3 py-1 text-xs font-bold text-white">QUẢN TRỊ</span>
    <nav className="space-y-1 text-sm" aria-label="Các mục quản trị">{links.map(({ href, label, key, icon: Icon }) => <Link key={key} href={href} aria-current={key === active ? "page" : undefined} className={`flex items-center gap-3 rounded-button px-3 py-3 ${key === active ? "bg-primary-dark font-bold" : "hover:bg-white/10"}`}><Icon size={17} aria-hidden="true" /> {label}</Link>)}</nav>
    <div className="mt-10 space-y-1 border-t border-white/20 pt-5 text-sm"><Link href="/" className="flex items-center gap-3 rounded-button px-3 py-3 hover:bg-white/10"><Home size={17} aria-hidden="true" /> Về trang người dùng</Link><button type="button" className="flex w-full items-center gap-3 rounded-button px-3 py-3 text-secondary hover:bg-white/10" onClick={onLogout}><LogOut size={17} aria-hidden="true" /> Đăng xuất</button></div>
  </aside>;
}
