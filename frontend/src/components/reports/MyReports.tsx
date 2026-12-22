"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { getMyReports } from "@/services/reportService";
import type { ReportDto } from "@/types/remaining";
import { Button, Pagination } from "@/components/ui";

const statusLabels = { pending: "Chờ xử lý", resolved: "Đã xử lý", rejected: "Đã từ chối" };
const reasonLabels = {
  misleading: "Thông tin sai lệch", scam: "Lừa đảo", inappropriate: "Nội dung không phù hợp",
  animal_abuse: "Ngược đãi động vật", spam: "Spam", commercial: "Quảng cáo thương mại", other: "Lý do khác",
};

export function MyReports() {
  const auth = useAuth();
  const [items, setItems] = useState<ReportDto[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!auth.isAuthenticated) return;
    let active = true;
    queueMicrotask(() => { if (active) setLoading(true); });
    void getMyReports(page).then((result) => {
      if (!active) return;
      if (result.success) {
        setItems(result.data.items);
        setTotalPages(result.data.totalPages);
        setError("");
      } else setError(result.message);
      setLoading(false);
    });
    return () => { active = false; };
  }, [auth.isAuthenticated, page]);

  return <section id="bao-cao" className="rounded-card border border-border bg-white p-5 sm:p-7" aria-labelledby="my-reports-heading">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 id="my-reports-heading" className="font-heading text-xl font-bold">Báo cáo của tôi</h2><p className="text-sm text-text-muted">Theo dõi kết quả xử lý các bài bạn đã báo cáo.</p></div><Button variant="outline" onClick={() => { setPage(1); void getMyReports(1).then((result) => { if (result.success) { setItems(result.data.items); setTotalPages(result.data.totalPages); setError(""); } else setError(result.message); }); }}>Làm mới</Button></div>
    {error && <p role="alert" className="mt-4 text-sm text-danger">{error}</p>}
    {loading ? <p role="status" className="mt-4 text-sm">Đang tải báo cáo…</p> : items.length === 0 ? <p className="mt-4 text-sm text-text-muted">Bạn chưa có báo cáo nào.</p> : <ul className="mt-4 space-y-3">{items.map((item) => <li key={item._id} className="rounded-input border border-border p-3 text-sm"><div className="flex flex-wrap items-center justify-between gap-2"><strong>{reasonLabels[item.reason]}</strong><span className="rounded-full bg-primary-soft px-2 py-1 text-xs font-bold text-primary-dark">{statusLabels[item.status]}</span></div><p className="mt-1 text-text-muted">Bài đăng #{item.postId.slice(-6)} · {new Intl.DateTimeFormat("vi-VN").format(new Date(item.createdAt))}</p>{item.resolutionNote && <p className="mt-2">Ghi chú: {item.resolutionNote}</p>}</li>)}</ul>}
    {totalPages > 1 && <div className="mt-4"><Pagination page={page} totalPages={totalPages} onPageChange={setPage} /></div>}
  </section>;
}
