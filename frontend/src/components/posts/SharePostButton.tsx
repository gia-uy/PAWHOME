
"use client";

import { useId, useState } from "react";
import { Share2 } from "lucide-react";

import { Button, useToast } from "@/components/ui";

interface SharePostButtonProps {
  postId: string;
  title: string;
}

export function SharePostButton({
  postId,
  title,
}: SharePostButtonProps) {
  const { toast } = useToast();

  const inputId = useId();

  const [isSharing, setIsSharing] = useState(false);
  const [fallbackUrl, setFallbackUrl] = useState<string | null>(null);

  async function handleShare() {
    if (isSharing) return;

    const url = new URL(
      `/posts/${encodeURIComponent(postId)}`,
      window.location.origin,
    ).href;

    setIsSharing(true);
    setFallbackUrl(null);

    try {
      if (typeof navigator.share === "function") {
        try {
          await navigator.share({
            title,
            url,
          });

          return;
        } catch (error) {
          if (
            error instanceof Error &&
            error.name === "AbortError"
          ) {
            return;
          }
        }
      }

      try {
        await navigator.clipboard.writeText(url);

        toast({
          message: "Đã sao chép liên kết bài đăng.",
          type: "success",
        });
      } catch {
        setFallbackUrl(url);

        toast({
          message: "Bạn có thể sao chép liên kết thủ công.",
          type: "info",
        });
      }
    } finally {
      setIsSharing(false);
    }
  }

  return (
    <div className="space-y-3">
      <Button
        variant="outline"
        onClick={handleShare}
        isLoading={isSharing}
        className="w-full"
      >
        <Share2 size={18} aria-hidden="true" />
        Chia sẻ bài đăng
      </Button>

      {fallbackUrl && (
        <div className="space-y-2">
          <label
            htmlFor={inputId}
            className="font-sans text-sm font-medium text-text"
          >
            Liên kết bài đăng
          </label>

          <input
            id={inputId}
            readOnly
            value={fallbackUrl}
            onFocus={(event) => event.currentTarget.select()}
            className="w-full rounded-button border border-border bg-card px-3 py-2 font-sans text-sm text-text"
          />
        </div>
      )}
    </div>
  );
}
