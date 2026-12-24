"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { chatImageAdapter } from "@/services/chatImageAdapter";

export function ChatImage({ imageId }: { imageId: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState(0);
  const [error, setError] = useState("");
  const refresh = useCallback(async () => {
    const result = await chatImageAdapter.access(imageId);
    if (result.success) { setUrl(result.data.url); setExpiresAt(Date.parse(result.data.expiresAt)); setError(""); }
    else { setUrl(null); setError(result.message); }
  }, [imageId]);
  useEffect(() => { void Promise.resolve().then(refresh); }, [refresh]);
  useEffect(() => {
    if (!expiresAt) return;
    const timer = setTimeout(() => { void refresh(); }, Math.max(1000, expiresAt - Date.now() - 30_000));
    return () => clearTimeout(timer);
  }, [expiresAt, refresh]);
  return <div>{url ? <Image src={url} alt="Ảnh trong cuộc trò chuyện" width={320} height={240} unoptimized className="max-h-80 rounded-card object-contain" onError={() => { setUrl(null); setError("Không thể tải ảnh. Hãy thử lại."); }} /> : <p className="text-sm">{error || "Đang tải ảnh…"}</p>}{error && <button type="button" className="text-sm font-bold underline" onClick={() => void refresh()}>Thử lại ảnh</button>}</div>;
}
