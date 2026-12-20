"use client";
import { useEffect, useRef, useState } from "react";
import { Avatar, Button, Input, Textarea } from "@/components/ui";
import { ShieldCheck, UserRound, FileWarning, MessageCircle, FileText, Bookmark, LogOut } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import MainLayout from "@/components/layout/MainLayout";
import { useAuth } from "@/context/AuthContext";
import { remainingMockService as api } from "@/services/remainingMockService";
import type { ReportDto } from "@/types/remaining";
import styles from "./ProfilePreview.module.css";
import { ChangePasswordForm } from "@/components/auth/ChangePasswordForm";

export default function ProfilePreview() {
  const auth = useAuth(); const router = useRouter();
  const [name, setName] = useState(""); const [phone, setPhone] = useState(""); const [bio, setBio] = useState(""); const [email, setEmail] = useState("");
  const [reports, setReports] = useState<ReportDto[]>([]); const [busy, setBusy] = useState(false); const [notice, setNotice] = useState(""); const guard = useRef(false);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [avatarError, setAvatarError] = useState("");
  const avatarUrl = useRef<string | null>(null);
  const saved = useRef({ name: "", phone: "", bio: "" });
  useEffect(() => () => { if (avatarUrl.current) URL.revokeObjectURL(avatarUrl.current); }, []);
  function clearAvatarPreview() { if (avatarUrl.current) URL.revokeObjectURL(avatarUrl.current); avatarUrl.current = null; setAvatarPreview(null); setAvatarError(""); }
  function chooseAvatar(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) { setAvatarError("Chọn ảnh JPG, PNG hoặc WebP tối đa 5 MB."); event.target.value = ""; return; }
    clearAvatarPreview();
    avatarUrl.current = URL.createObjectURL(file);
    setAvatarPreview(avatarUrl.current);
    event.target.value = "";
  }
  useEffect(() => { void api.getProfile().then((r) => { if (r.success) { setName(r.data.name); setPhone(r.data.phone ?? ""); setBio(r.data.bio ?? ""); setEmail(r.data.email); saved.current = { name: r.data.name, phone: r.data.phone ?? "", bio: r.data.bio ?? "" }; } }); void api.getMineReports().then((r) => { if (r.success) setReports(r.data.items); }); }, []);
  async function save(event: React.FormEvent) { event.preventDefault(); if (guard.current) return; guard.current = true; setBusy(true); setNotice(""); const clean = name.trim(); if (clean.length < 2 || clean.length > 80 || bio.length > 300 || (phone && !/^\+?\d{7,15}$/.test(phone))) setNotice("Kiểm tra tên (2–80 ký tự), số điện thoại và giới thiệu (tối đa 300 ký tự)."); else { const r = await api.updateProfile({ name: clean, phone: phone || null, bio: bio || null }); if (r.success) saved.current = { name: clean, phone, bio }; setNotice(r.success ? `Đã lưu thông tin vào dữ liệu mẫu.${avatarPreview ? " Ảnh chỉ được xem trước, chưa tải lên." : " Chưa cập nhật tài khoản thật."}` : r.message); } setBusy(false); guard.current = false; }
  return <MainLayout auth={auth}><div className="mx-auto max-w-7xl px-4 py-8 sm:px-6"><p className="mb-4 text-sm font-bold text-primary-dark">BẢN XEM THỬ · DỮ LIỆU HỒ SƠ MẪU</p><div className={styles.layout}>
    <aside aria-label="Tài khoản và điều hướng" className="rounded-card border border-border bg-white p-6 md:sticky md:top-6">
      <div className="flex flex-col items-center pb-5 text-center"><div className="rounded-full bg-accent p-4"><Avatar name={name || "Người dùng"} src={avatarPreview} size="lg" /></div><h2 className="mt-3 font-heading text-xl font-bold">{name || "Hồ sơ của bạn"}</h2><p className="mt-1 max-w-full break-all text-sm text-text-muted">{email}</p></div>
      <nav className="space-y-1 border-t border-border pt-5" aria-label="Mục hồ sơ"><a href="#thong-tin" className="flex items-center gap-3 rounded-button bg-primary-dark px-4 py-3 font-bold text-white"><UserRound size={18} aria-hidden="true" /> Thông tin cá nhân</a><Link href="/my-posts" className="flex items-center gap-3 rounded-button px-4 py-3 hover:bg-primary-soft"><FileText size={18} aria-hidden="true" /> Bài đăng của tôi</Link><Link href="/saved" className="flex items-center gap-3 rounded-button px-4 py-3 hover:bg-primary-soft"><Bookmark size={18} aria-hidden="true" /> Bài viết đã lưu</Link><Link href="/messages" className="flex items-center gap-3 rounded-button px-4 py-3 hover:bg-primary-soft"><MessageCircle size={18} aria-hidden="true" /> Tin nhắn</Link><a href="#bao-cao" className="flex items-center gap-3 rounded-button px-4 py-3 hover:bg-primary-soft"><FileWarning size={18} aria-hidden="true" /> Báo cáo của tôi</a><a href="#bao-mat" className="flex items-center gap-3 rounded-button px-4 py-3 hover:bg-primary-soft"><ShieldCheck size={18} aria-hidden="true" /> Đổi mật khẩu</a><button type="button" className="flex w-full items-center gap-3 rounded-button px-4 py-3 text-danger hover:bg-secondary-soft" onClick={() => { void auth.logout().then((result) => { if (result.success) router.replace("/login"); else setNotice(result.message); }); }}><LogOut size={18} aria-hidden="true" /> Đăng xuất</button></nav>
    </aside>
    <div className={styles.content}>
      <div><h1 className="font-heading text-3xl font-bold">Thông tin cá nhân</h1><p className="mt-1 text-sm text-text-muted">Cập nhật hồ sơ để người khác dễ liên hệ với bạn hơn.</p></div>
      {notice && <p role="status" className="rounded-card border border-primary bg-primary-soft p-4">{notice}</p>}
      <form id="thong-tin" onSubmit={save} className="overflow-hidden rounded-card border border-border bg-white shadow-sm">
        <div className="relative flex h-36 items-center justify-center overflow-hidden bg-accent"><Image src="/images/profile-paw.svg" width={66} height={70.125} alt="" className="relative z-10" /><div className="absolute -right-10 -top-14 h-56 w-56 rounded-full bg-success-soft" /></div>
        <div className="space-y-5 p-5 sm:p-8">
          <div className="flex flex-wrap items-center gap-5"><div className="rounded-full bg-accent p-3"><Avatar name={name || "Người dùng"} src={avatarPreview} size="lg" /></div><div><p className="font-bold">Ảnh đại diện</p><p className="text-sm text-text-muted">JPG, PNG hoặc WebP tối đa 5 MB. Ảnh chỉ xem trước trên máy này.</p><div className="mt-2 flex flex-wrap items-center gap-3"><label htmlFor="profile-avatar" className="cursor-pointer rounded-button bg-primary-soft px-3 py-2 text-sm font-bold text-primary-dark focus-within:ring-2 focus-within:ring-primary">Chọn ảnh xem trước<input id="profile-avatar" type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={chooseAvatar} /></label>{avatarPreview && <Button variant="ghost" onClick={clearAvatarPreview}>Bỏ ảnh</Button>}</div>{avatarError && <p role="alert" className="mt-2 text-sm text-danger">{avatarError}</p>}</div></div>
          <div className="grid gap-4 sm:grid-cols-2"><Input label="Họ và tên" value={name} onChange={(e) => setName(e.target.value)} required /><Input label="Email" value={email} readOnly aria-describedby="profile-email-note" /></div><p id="profile-email-note" className="-mt-3 text-right text-xs text-text-muted">Email dùng để đăng nhập, không thể thay đổi.</p>
          <div className="grid gap-4 sm:grid-cols-2"><Input label="Số điện thoại" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Không bắt buộc" /></div>
          <Textarea label="Giới thiệu" value={bio} maxLength={300} onChange={(e) => setBio(e.target.value)} placeholder="Một vài điều về bạn và thú cưng…" /><p className="-mt-3 text-right text-xs text-text-muted">{bio.length}/300</p>
          <div className="flex flex-wrap gap-3 border-t border-border pt-5"><Button variant="outline" onClick={() => { setName(saved.current.name); setPhone(saved.current.phone); setBio(saved.current.bio); clearAvatarPreview(); setNotice(""); }} disabled={busy}>Hủy thay đổi</Button><Button type="submit" isLoading={busy}>Lưu thay đổi</Button></div>
        </div>
      </form>
      <section id="bao-cao" className="rounded-card border border-border bg-white p-5 shadow-sm sm:p-7"><div className="flex items-start gap-3"><span className="rounded-xl bg-cream p-2 text-text"><FileWarning aria-hidden="true" /></span><div><h2 className="font-heading text-xl font-bold">Báo cáo của tôi</h2><p className="text-sm text-text-muted">Theo dõi các bài viết bạn đã báo cáo.</p></div></div>{reports.length ? <ul className="mt-5 space-y-3">{reports.map((r) => <li key={r._id} className="rounded-xl border border-border p-4"><p className="font-semibold">Bài viết #{r.postId.slice(-6)}</p><p className="mt-1 text-sm text-text-muted">Lý do: {r.reason}</p><span className="mt-3 inline-block rounded-full bg-primary-soft px-3 py-1 text-xs font-bold text-primary-dark">{r.status === "pending" ? "Đang chờ xử lý" : r.status === "resolved" ? "Đã xử lý" : "Đã từ chối"}</span></li>)}</ul> : <p className="mt-5 text-sm text-text-muted">Bạn chưa gửi báo cáo nào.</p>}</section>
      <div><p className="mb-3 text-sm font-bold text-primary-dark">Đổi mật khẩu dùng tài khoản thật; các mục hồ sơ khác vẫn là dữ liệu mẫu.</p><ChangePasswordForm /></div>
    </div>
  </div></div></MainLayout>;
}
