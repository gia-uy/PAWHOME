"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Eye, LockKeyhole, UnlockKeyhole } from "lucide-react";
import { AdminGuard } from "@/components/auth/AuthGuard";
import { useAuth } from "@/context/AuthContext";
import { Avatar, Button, ConfirmDialog, Modal, Pagination } from "@/components/ui";
import AdminSidebar from "@/components/remaining/AdminSidebar";
import { deleteUser, getAdminUsers, setUserLock } from "@/services/adminUserService";
import type { AdminUser } from "@/types/remaining";
import styles from "@/components/remaining/AdminUsersFigma.module.css";

type Action = { user: AdminUser; kind: "lock" | "delete" };

function Content() {
  const { user: currentUser, logout } = useAuth();
  const [items, setItems] = useState<AdminUser[]>([]);
  const [keyword, setKeyword] = useState("");
  const [search, setSearch] = useState("");
  const [locked, setLocked] = useState("all");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<AdminUser | null>(null);
  const [action, setAction] = useState<Action | null>(null);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const requestId = useRef(0);

  useEffect(() => { const timer = setTimeout(() => { setPage(1); setSearch(keyword.trim()); }, 300); return () => clearTimeout(timer); }, [keyword]);
  const load = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    const result = await getAdminUsers(search, locked, page);
    if (id !== requestId.current) return;
    if (result.success) { setItems(result.data.items); setTotal(result.data.total); setTotalPages(result.data.totalPages); setError(""); }
    else { setItems([]); setError(result.message); }
    setLoading(false);
  }, [search, locked, page]);
  useEffect(() => { queueMicrotask(() => { void load(); }); }, [load]);

  async function confirmAction() {
    if (!action || busyRef.current) return;
    busyRef.current = true; setBusy(true);
    const result = action.kind === "delete" ? await deleteUser(action.user._id) : await setUserLock(action.user._id, !action.user.isLocked);
    if (result.success) { setAction(null); setSelected(null); await load(); }
    else setError(result.message);
    setBusy(false); busyRef.current = false;
  }

  return <div className={styles.layout}>
    <AdminSidebar active="users" onLogout={() => { void logout(); }} />
    <main className={styles.main}>
      <div className="mb-7 flex flex-wrap items-center justify-between gap-4"><div><h1 className="font-heading text-3xl font-bold">Quản lý tài khoản</h1><p className="text-sm text-text-muted">Tìm kiếm, khóa hoặc xóa tài khoản.</p></div><div className="flex items-center gap-2"><Avatar name={currentUser?.name ?? "Admin"} size="md" /><span className="text-sm">{currentUser?.name}</span></div></div>
      <section className="rounded-card border border-border bg-white p-4 sm:p-6" aria-label="Danh sách tài khoản">
        <div className="flex flex-wrap gap-3"><label className="flex-1 text-sm">Tìm theo tên hoặc email<input className="mt-1 w-full rounded-input border border-border p-3" value={keyword} onChange={(event) => setKeyword(event.target.value)} maxLength={100} /></label><label className="text-sm">Trạng thái<select className="mt-1 block rounded-input border border-border bg-white p-3" value={locked} onChange={(event) => { setLocked(event.target.value); setPage(1); }}><option value="all">Tất cả</option><option value="false">Hoạt động</option><option value="true">Đã khóa</option></select></label></div>
        {error && <div role="alert" className="mt-4 rounded-input bg-secondary-soft p-3 text-danger">{error} <button type="button" className="underline" onClick={() => void load()}>Thử lại</button></div>}
        {loading ? <p role="status" className="p-6">Đang tải tài khoản…</p> : <div className={`mt-4 ${styles.tableWrap}`}><table className={styles.table}><thead><tr><th>Người dùng</th><th>Vai trò</th><th>Ngày tham gia</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>{items.map((user) => <tr key={user._id}><td><strong className="block">{user.name}</strong><span className="text-xs text-text-muted">{user.email}</span></td><td><span className={user.role === "admin" ? "rounded-full bg-text px-2.5 py-1 text-xs font-bold text-white" : "text-text-muted"}>{user.role === "admin" ? "Admin" : "User"}</span></td><td>{new Intl.DateTimeFormat("vi-VN", { month: "2-digit", year: "numeric" }).format(new Date(user.createdAt))}</td><td><span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${user.isLocked ? "bg-secondary-soft text-danger" : "bg-success-soft text-success"}`}><span className="size-1.5 rounded-full bg-current" aria-hidden="true" />{user.isLocked ? "Đã khóa" : "Hoạt động"}</span></td><td><div className="flex flex-wrap gap-2"><button type="button" className="inline-flex items-center gap-1 rounded-button px-2 py-2 text-xs font-bold text-primary-dark hover:bg-primary-soft focus-visible:outline-2 focus-visible:outline-primary" onClick={() => setSelected(user)}><Eye size={15} aria-hidden="true" /> Xem</button>{user._id !== currentUser?._id && <button type="button" className={`inline-flex items-center gap-1 rounded-button px-2 py-2 text-xs font-bold focus-visible:outline-2 focus-visible:outline-primary ${user.isLocked ? "bg-success-soft text-success hover:brightness-95" : "bg-secondary-soft text-danger hover:brightness-95"}`} onClick={() => setAction({ user, kind: "lock" })}>{user.isLocked ? <UnlockKeyhole size={15} aria-hidden="true" /> : <LockKeyhole size={15} aria-hidden="true" />}{user.isLocked ? "Mở khóa" : "Khóa"}</button>}</div></td></tr>)}</tbody></table>{items.length === 0 && <p className="p-6 text-center text-text-muted">Không có tài khoản phù hợp.</p>}</div>}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm text-text-muted"><p>{total} tài khoản</p><Pagination page={page} totalPages={totalPages} onPageChange={setPage} /></div>
      </section>
    </main>
    <Modal isOpen={selected !== null} onClose={() => setSelected(null)} title="Chi tiết tài khoản">{selected && <div className="space-y-3 text-sm"><p><strong>Họ tên:</strong> {selected.name}</p><p><strong>Email:</strong> {selected.email}</p><p><strong>Vai trò:</strong> {selected.role}</p><p><strong>Trạng thái:</strong> {selected.isLocked ? "Đã khóa" : "Hoạt động"}</p>{selected._id !== currentUser?._id && <Button variant="danger" onClick={() => { setAction({ user: selected, kind: "delete" }); setSelected(null); }}>Xóa tài khoản</Button>}</div>}</Modal>
    <ConfirmDialog isOpen={action !== null} onClose={() => !busy && setAction(null)} title={action?.kind === "delete" ? "Xóa tài khoản" : action?.user.isLocked ? "Mở khóa tài khoản" : "Khóa tài khoản"} message={action?.kind === "delete" ? "Tài khoản sẽ bị xóa mềm và tất cả phiên đăng nhập sẽ hết hiệu lực." : action?.user.isLocked ? "Xác nhận mở khóa tài khoản? Người dùng cần đăng nhập lại." : "Tài khoản sẽ bị khóa và tất cả phiên đăng nhập sẽ hết hiệu lực."} confirmLabel="Xác nhận" onConfirm={confirmAction} isLoading={busy} />
  </div>;
}

export default function AdminUsersPage() { return <AdminGuard><Content /></AdminGuard>; }
