
"use client";

import {
  useRef,
  useState,
  type FormEvent,
} from "react";

import { Send } from "lucide-react";

import {
  Button,
  Textarea,
} from "@/components/ui";

import type { ApiResponse } from "@/types/post";

interface CommentComposerProps {
  label?: string;
  placeholder?: string;
  submitLabel?: string;
  initialContent?: string;
  disabled?: boolean;

  onSubmit: (
    content: string,
  ) => Promise<ApiResponse<unknown>>;

  onCancel?: () => void;
}

export function CommentComposer({
  label = "Viết bình luận",
  placeholder = "Chia sẻ thông tin hữu ích...",
  submitLabel = "Gửi bình luận",
  initialContent = "",
  disabled = false,
  onSubmit,
  onCancel,
}: CommentComposerProps) {
  const [content, setContent] = useState(initialContent);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const pending = useRef(false);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (disabled || pending.current) return;

    const value = content.trim();

    if (value.length < 1 || value.length > 500) {
      setError("Nội dung phải từ 1 đến 500 ký tự.");
      return;
    }

    pending.current = true;
    setSubmitting(true);
    setError("");

    try {
      const result = await onSubmit(value);

      if (!result.success) {
        setError(
          result.errors?.find(
            (item) => item.field === "content",
          )?.message ?? result.message,
        );

        return;
      }

      setContent("");
    } catch {
      setError(
        "Không thể gửi bình luận. Vui lòng thử lại.",
      );
    } finally {
      pending.current = false;
      setSubmitting(false);
    }
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className="space-y-3"
    >
      <Textarea
        label={label}
        placeholder={placeholder}
        value={content}
        rows={3}
        maxLength={500}
        required
        error={error || undefined}
        disabled={disabled || submitting}
        onChange={(event) => {
          setContent(event.target.value);

          if (error) {
            setError("");
          }
        }}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="font-sans text-xs text-text-muted">
          {content.length}/500 ký tự
        </span>

        <div className="flex flex-wrap gap-2">
          {onCancel && (
            <Button
              variant="ghost"
              disabled={disabled || submitting}
              onClick={onCancel}
            >
              Hủy
            </Button>
          )}

          <Button
            type="submit"
            isLoading={submitting}
            disabled={disabled || content.trim().length === 0}
          >
            <Send size={16} aria-hidden="true" />
            {submitLabel}
          </Button>
        </div>
      </div>
    </form>
  );
}
