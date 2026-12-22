"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AdminGuard } from "@/components/auth/AuthGuard";
import { useAuth } from "@/context/AuthContext";
import { Avatar, Button, ConfirmDialog, Pagination } from "@/components/ui";
import AdminSidebar from "@/components/remaining/AdminSidebar";
import { deleteAdminReport, getAdminReports, processAdminReport } from "@/services/adminReportService";
import type { AdminReport, ReportReason, ReportStatus } from "@/types/remaining";
import layout from "@/components/remaining/AdminUsersFigma.module.css";
import styles from "@/components/remaining/AdminReportsFigma.module.css";

const reasons: { value: ReportReason | "all"; label: string }[] = [
  { value: "all", label: "Tất cả lý do" },
  { value: "misleading", label: "Thông tin sai lệch" },
  { value: "scam", label: "Lừa đảo" },
  { value: "inappropriate", label: "Nội dung không phù hợp" },
  { value: "animal_abuse", label: "Ngược đãi động vật" },
  { value: "spam", label: "Spam" },
  { value: "commercial", label: "Quảng cáo thương mại" },
  { value: "other", label: "Lý do khác" },
];
const statusLabels = { pending: "Chờ xử lý", resolved: "Đã xử lý", rejected: "Đã từ chối" };
type Decision = "resolved" | "rejected" | "hide_post" | "delete_post" | "delete";

function Content() {
  const { user, logout } = useAuth();
  const [items, setItems] = useState<AdminReport[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [status, setStatus] = useState<ReportStatus | "all">("pending");
  const [reason, setReason] = useState<ReportReason | "all">("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [decision, setDecision] = useState<Decision | null>(null);
  const [busy, setBusy] = useState(false);
  const requestId = useRef(0);
  const inFlight = useRef(false);

  const load = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    const result = await getAdminReports({ reason, status, page, from, to });
    if (id !== requestId.current) return;
    if (result.success) {
      setItems(result.data.items);
      setTotal(result.data.total);
      setTotalPages(result.data.totalPages);
      setError("");
    } else {
      setItems([]);
      setError(result.message);
    }
    setLoading(false);
  }, [reason, status, page, from, to]);
  useEffect(() => { queueMicrotask(() => { void load(); }); }, [load]);

  const selected = items.find((item) => item._id === selectedId) ?? null;
  async function confirmDecision() {
    if (!selected || !decision || inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    const result = decision === "delete"
      ? await deleteAdminReport(selected._id)
      : await processAdminReport(selected._id, decision === "rejected" ? "rejected" : "resolved", decision === "hide_post" || decision === "delete_post" ? decision : "none", note);
    if (result.success) {
      setDecision(null);
      setSelectedId(null);
      setNote("");
      await load();
    } else setError(result.message);
    setBusy(false);
    inFlight.current = false;
  }

  return <div className={layout.layout}>
    <AdminSidebar active="reports" onLogout={() => { void logout(); }} />
    <main className={layout.main}>
      <div className="mb-7 flex flex-wrap items-center justify-between gap-4"><div><h1 className="font-heading text-3xl font-bold">Báo cáo vi phạm</h1><p className="text-sm text-text-muted">Tiếp nhận và xử lý báo cáo của người dùng.</p></div><div className="flex items-center gap-2"><Avatar name={user?.name ?? "Admin"} size="md" /><span className="text-sm">{user?.name}</span></div></div>
      <div className={styles.columns}>
        <section className="min-w-0 rounded-card border border-border bg-white p-4 sm:p-5" aria-label="Danh sách báo cáo">
          <div className="flex flex-wrap gap-3">
            <label className="text-sm">Trạng thái<select className="mt-1 block rounded-input border border-border bg-white p-2" value={status} onChange={(event) => { setStatus(event.target.value as typeof status); setPage(1); setSelectedId(null); }}><option value="pending">Chờ xử lý</option><option value="resolved">Đã xử lý</option><option value="rejected">Đã từ chối</option><option value="all">Tất cả</option></select></label>
            <label className="text-sm">Lý do<select className="mt-1 block rounded-input border border-border bg-white p-2" value={reason} onChange={(event) => { setReason(event.target.value as typeof reason); setPage(1); setSelectedId(null); }}>{reasons.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
            <label className="text-sm">Từ ngày<input type="date" className="mt-1 block rounded-input border border-border p-2" value={from} onChange={(event) => { setFrom(event.target.value); setPage(1); }} /></label>
            <label className="text-sm">Đến ngày<input type="date" className="mt-1 block rounded-input border border-border p-2" value={to} onChange={(event) => { setTo(event.target.value); setPage(1); }} /></label>
          </div>
          {error && <p role="alert" className="mt-4 rounded-input bg-secondary-soft p-3 text-sm text-danger">{error} <button type="button" className="underline" onClick={() => void load()}>Thử lại</button></p>}
          {loading ? <p role="status" className="p-6">Đang tải báo cáo…</p> : <div className={layout.tableWrap}><table className={layout.table}><thead><tr><th>Bài đăng</th><th>Lý do</th><th>Người báo cáo</th><th>Trạng thái</th></tr></thead><tbody>{items.map((item) => <tr key={item._id} className={selectedId === item._id ? "bg-primary-soft" : ""}><td><button type="button" className="max-w-48 truncate text-left font-bold text-primary-dark underline" onClick={() => { setSelectedId(item._id); setNote(item.resolutionNote ?? ""); }}>{item.post?.title ?? "Bài đăng không còn công khai"}</button></td><td>{reasons.find((reason) => reason.value === item.reason)?.label}</td><td>{item.reporter?.name ?? "Tài khoản không còn khả dụng"}</td><td>{statusLabels[item.status]}</td></tr>)}</tbody></table>{items.length === 0 && <p className="p-6 text-center text-text-muted">Không có báo cáo phù hợp.</p>}</div>}
          <div className="mt-5 flex items-center justify-between gap-3 text-sm text-text-muted"><span>{total} báo cáo</span><Pagination page={page} totalPages={totalPages} onPageChange={setPage} /></div>
        </section>
        <aside className="min-w-0 rounded-card border border-border bg-white p-5" aria-label="Chi tiết báo cáo">
          {selected ? <><div className="flex items-start justify-between gap-2"><h2 className="font-heading text-xl font-bold">Chi tiết báo cáo</h2><span className="rounded-full bg-cream px-2 py-1 text-xs font-bold">{statusLabels[selected.status]}</span></div>
            <p className="mt-4 font-bold">{selected.post?.title ?? "Bài đăng không còn công khai"}</p>
            {selected.post && !selected.post.isHidden && !selected.post.deletedAt && <Link className="text-sm font-bold text-primary-dark underline" href={`/posts/${selected.postId}`}>Xem bài đăng</Link>}
            <dl className="mt-5 space-y-2 text-sm"><div><dt className="text-text-muted">Lý do</dt><dd className="font-semibold">{reasons.find((reason) => reason.value === selected.reason)?.label}</dd></div><div><dt className="text-text-muted">Người báo cáo</dt><dd>{selected.reporter?.name ?? "Tài khoản không còn khả dụng"}</dd></div><div><dt className="text-text-muted">Ngày gửi</dt><dd>{new Intl.DateTimeFormat("vi-VN").format(new Date(selected.createdAt))}</dd></div></dl>
            <div className="mt-4 rounded-input bg-secondary-soft p-3 text-sm"><strong>Mô tả</strong><p>{selected.description ?? "Không có mô tả."}</p></div>
            {selected.status === "pending" ? <><label className="mt-5 block text-sm font-bold">Ghi chú xử lý<textarea className="mt-1 w-full rounded-input border border-border p-3 font-normal" value={note} onChange={(event) => setNote(event.target.value)} maxLength={500} rows={3} /></label><div className="mt-3 grid gap-2"><Button variant="outline" disabled={busy} onClick={() => setDecision("hide_post")}>Ẩn bài đăng</Button><Button variant="danger" disabled={busy} onClick={() => setDecision("delete_post")}>Xóa bài đăng</Button><Button variant="outline" disabled={busy} onClick={() => setDecision("resolved")}>Xử lý, không tác động bài</Button><Button variant="ghost" disabled={busy} onClick={() => setDecision("rejected")}>Bỏ qua báo cáo</Button></div></> : <><p className="mt-4 text-sm text-text-muted">{selected.resolutionNote ?? "Không có ghi chú xử lý."}</p><Button variant="danger" className="mt-4" disabled={busy} onClick={() => setDecision("delete")}>Xóa báo cáo</Button></>}</> : <p className="text-sm text-text-muted">Chọn báo cáo để xem chi tiết.</p>}
        </aside>
      </div>
    </main>
    <ConfirmDialog isOpen={decision !== null} onClose={() => !busy && setDecision(null)} title={decision === "delete" ? "Xóa báo cáo" : decision === "rejected" ? "Bỏ qua báo cáo" : decision === "hide_post" ? "Ẩn bài đăng" : decision === "delete_post" ? "Xóa bài đăng" : "Xử lý báo cáo"} message={decision === "delete" ? "Báo cáo đã xử lý sẽ được xóa mềm." : decision === "rejected" ? "Báo cáo sẽ chuyển sang trạng thái từ chối." : decision === "hide_post" ? "Bài đăng sẽ bị ẩn và báo cáo được đánh dấu đã xử lý." : decision === "delete_post" ? "Bài đăng sẽ bị xóa mềm và báo cáo được đánh dấu đã xử lý." : "Báo cáo sẽ được đánh dấu đã xử lý, không thay đổi bài đăng."} confirmLabel="Xác nhận" onConfirm={confirmDecision} isLoading={busy} />
  </div>;
}

export default function AdminReportsPage() { return <AdminGuard><Content /></AdminGuard>; }
