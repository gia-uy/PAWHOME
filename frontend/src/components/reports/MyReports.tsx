"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { getMyReports } from "@/services/reportService";
import type { Paged, ReportDto } from "@/types/remaining";

const statusLabel = { pending: "Đang chờ xử lý", resolved: "Đã xử lý", rejected: "Đã từ chối" };
const reasonLabel = {
  misleading: "Thông tin sai lệch", scam: "Lừa đảo", inappropriate: "Nội dung không phù hợp",
  animal_abuse: "Ngược đãi động vật", spam: "Spam", commercial: "Quảng cáo thương mại", other: "Lý do khác",
};

export function MyReports() {
  const auth = useAuth();
  const [page, setPage] = useState(1);
  const [reload, setReload] = useState(0);
  const [result, setResult] = useState<Paged<ReportDto> | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!auth.isAuthenticated) return;
    let active = true;
    void Promise.resolve().then(() => { if (active) { setLoading(true); setError(""); } return getMyReports(page); }).then((response) => {
      if (!active) return;
      if (response.success) setResult(response.data);
      else setError(response.message);
      setLoading(false);
    });
    return () => { active = false; };
  }, [auth.isAuthenticated, page, reload]);

  return <section id="bao-cao" className="rounded-card border border-border bg-white p-5 sm:p-7">
    <h2 className="font-heading text-xl font-bold">Báo cáo của tôi</h2>
    {loading && <p role="status" className="mt-4">Đang tải báo cáo…</p>}
    {error && <div role="alert" className="mt-4"><p>{error}</p><Button variant="outline" onClick={() => setReload((current) => current + 1)} className="mt-2">Thử lại</Button></div>}
    {!loading && !error && result?.items.length === 0 && <p className="mt-4 text-text-muted">Bạn chưa gửi báo cáo nào.</p>}
    {!loading && !error && result && result.items.length > 0 && <>
      <ul className="mt-4 space-y-3">{result.items.map((item) => <li key={item._id} className="rounded-input border border-border p-4"><p className="font-semibold">Bài viết #{item.postId.slice(-6)}</p><p className="text-sm text-text-muted">Lý do: {reasonLabel[item.reason]}</p><p className="text-sm">{statusLabel[item.status]}</p></li>)}</ul>
      <div className="mt-4 flex gap-2"><Button variant="outline" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>Trước</Button><Button variant="outline" disabled={page >= result.totalPages} onClick={() => setPage((current) => current + 1)}>Sau</Button></div>
    </>}
  </section>;
}
