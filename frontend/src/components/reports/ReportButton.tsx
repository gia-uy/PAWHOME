"use client";

import { useRef, useState, type FormEvent } from "react";
import { usePathname } from "next/navigation";
import { Flag } from "lucide-react";
import { Button, Modal, useToast } from "@/components/ui";
import LoginRequiredModal from "@/components/ui/LoginRequiredModal";
import { useAuth } from "@/context/AuthContext";
import { createReport } from "@/services/reportService";
import type { ReportReason } from "@/types/remaining";

const reasons: { value: ReportReason; label: string }[] = [
  { value: "misleading", label: "Thông tin sai lệch" },
  { value: "scam", label: "Lừa đảo" },
  { value: "inappropriate", label: "Nội dung không phù hợp" },
  { value: "animal_abuse", label: "Ngược đãi động vật" },
  { value: "spam", label: "Spam" },
  { value: "commercial", label: "Quảng cáo thương mại" },
  { value: "other", label: "Lý do khác" },
];

export function ReportButton({ postId, iconOnly = false }: { postId: string; iconOnly?: boolean }) {
  const auth = useAuth();
  const { toast } = useToast();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason>("misleading");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    if (reason === "other" && !description.trim()) { setError("Vui lòng mô tả lý do báo cáo."); return; }
    inFlight.current = true;
    setBusy(true);
    setError("");
    try {
      const result = await createReport(postId, reason, description);
      if (result.success) { setOpen(false); toast({ type: "success", message: "Đã gửi báo cáo. Quản trị viên sẽ xem xét." }); }
      else setError(result.message);
    } catch {
      setError("Không thể gửi báo cáo. Vui lòng thử lại.");
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return <>
    {iconOnly
      ? <button type="button" title="Báo cáo bài đăng" aria-label="Báo cáo bài đăng" disabled={auth.isLoading} onClick={() => auth.isAuthenticated ? setOpen(true) : setLoginOpen(true)} className="rounded-full p-2 text-text hover:bg-primary-soft focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50"><Flag size={18} aria-hidden="true" /></button>
      : <Button variant="outline" disabled={auth.isLoading} onClick={() => auth.isAuthenticated ? setOpen(true) : setLoginOpen(true) } >
  <Flag size={18} aria-hidden="true" />
  Báo cáo bài viết
  </Button>
}
    <LoginRequiredModal isOpen={loginOpen} onClose={() => setLoginOpen(false)} returnTo={pathname} />
    <Modal isOpen={open} onClose={() => { if (!busy) setOpen(false); }} title="Báo cáo bài viết">
      <form onSubmit={submit} className="space-y-4">
        <p className="text-sm text-text-muted">Chọn lý do phù hợp để quản trị viên xem xét.</p>
        <label className="block font-bold">Lý do<select className="mt-1 block w-full rounded-input border border-border p-3" value={reason} onChange={(event) => setReason(event.target.value as ReportReason)}>{reasons.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
        <label className="block font-bold">Mô tả {reason === "other" ? "(bắt buộc với lý do khác)" : "(không bắt buộc)"}<textarea className="mt-1 block w-full rounded-input border border-border p-3" maxLength={500} value={description} onChange={(event) => setDescription(event.target.value)} required={reason === "other"} rows={4} /></label>
        {error && <p role="alert" className="text-danger">{error}</p>}
        <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setOpen(false)} disabled={busy}>Hủy</Button><Button type="submit" isLoading={busy}>Gửi báo cáo</Button></div>
      </form>
    </Modal>
  </>;
}
