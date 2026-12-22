"use client";

import { useEffect, useState } from "react";
import { Avatar } from "@/components/ui";

const MAX_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export interface AvatarPickerProps {
  name: string;
  currentUrl: string | null;
  disabled?: boolean;
  removeCurrent?: boolean;
  onSelect(file: File | null): void;
  onRemove(): void;
}

export function AvatarPicker({ name, currentUrl, disabled, removeCurrent = false, onSelect, onRemove }: AvatarPickerProps) {
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState("");
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  function choose(file: File | undefined) {
    if (!file) return;
    if (!ALLOWED_TYPES.has(file.type) || file.size > MAX_SIZE || file.size === 0) {
      setError("Chọn ảnh JPG, PNG hoặc WebP tối đa 5 MB.");
      return;
    }
    setError("");
    setPreview(URL.createObjectURL(file));
    onSelect(file);
  }

  return <div className="w-fit max-w-full space-y-3 rounded-card border border-border p-3">
    <div className="flex items-center gap-4"><Avatar name={name} src={preview ?? (removeCurrent ? null : currentUrl)} size="lg" /><div className="min-w-0"><p className="font-bold">Ảnh đại diện</p><p className="text-sm text-text-muted">JPG, PNG hoặc WebP · tối đa 5 MB</p></div></div>
    <div className="flex flex-wrap items-center gap-3"><label className="inline-block cursor-pointer rounded-button border border-border px-4 py-2 font-bold focus-within:ring-2 focus-within:ring-primary">Chọn ảnh<input type="file" accept="image/jpeg,image/png,image/webp" disabled={disabled} className="sr-only" onChange={(event) => { choose(event.target.files?.[0]); event.target.value = ""; }} /></label>
    {currentUrl && !removeCurrent && <button type="button" disabled={disabled} className="text-sm font-bold text-danger underline disabled:opacity-50" onClick={() => { setPreview(null); onRemove(); }}>Xóa ảnh đại diện</button>}</div>
    {preview && <><p role="status" className="text-sm text-text-muted">Ảnh mới chỉ được xem trước, chưa tải lên hoặc lưu vào hồ sơ.</p><button type="button" disabled={disabled} className="text-sm font-bold text-primary-dark underline" onClick={() => { setPreview(null); onSelect(null); }}>Bỏ ảnh đã chọn</button></>}
    {removeCurrent && <p role="status" className="text-sm text-text-muted">Ảnh sẽ được xóa khi bạn bấm Lưu thay đổi.</p>}
    {error && <p role="alert" className="text-sm text-danger">{error}</p>}
  </div>;
}
