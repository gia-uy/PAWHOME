"use client";

/**
 * PawHome - Shared save / unsave button
 * Contract v1.4, TV1-09 (Uy).
 */

import { useEffect, useRef, useState } from "react";

import {
  Bookmark,
  LoaderCircle,
  RefreshCw,
} from "lucide-react";

import {
  LoginRequiredModal,
  useToast,
} from "@/components/ui";

import { useSavedPosts } from "@/context/SavedPostContext";

interface BookmarkButtonProps {
  postId: string;
  variant?: "icon" | "button";
  className?: string;
}

export default function BookmarkButton({
  postId,
  variant = "icon",
  className = "",
}: BookmarkButtonProps) {
  const savedPosts = useSavedPosts();
  const { toast } = useToast();

  const [loginRequired, setLoginRequired] =
    useState(false);

  const [returnTo, setReturnTo] = useState("/");

  const mounted = useRef(false);

  const viewerId = savedPosts?.viewerId ?? null;

  const isAuthLoading =
    savedPosts?.isAuthLoading ?? false;

  const loadStatus = savedPosts?.loadStatus;

  const entry = savedPosts?.entries[postId];

  const isSaved = entry?.isSaved === true;

  const statusError = Boolean(
    viewerId && entry?.error
  );

  const pending = isAuthLoading || Boolean(
    viewerId && (
      !entry ||
      entry.pending ||
      (entry.isSaved === null && !entry.error)
    ),
  );

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);

  // Kiểm tra trạng thái lưu của tài khoản hiện tại

  useEffect(() => {
    if (!viewerId || isAuthLoading || !loadStatus) {
      return;
    }

    let active = true;

    queueMicrotask(() => {
      if (active) void loadStatus(postId);
    });

    return () => {
      active = false;
    };
  }, [postId, viewerId, isAuthLoading, loadStatus]);

  // Mở modal yêu cầu đăng nhập

  function openLoginModal() {
    setReturnTo(
      window.location.pathname +
      window.location.search
    );

    setLoginRequired(true);
  }

  // Xử lý thao tác lưu / bỏ lưu

  async function handleClick() {
    if (!savedPosts || pending) return;

    if (!viewerId) {
      openLoginModal();
      return;
    }

    // Cho phép thử tải lại trạng thái nếu gặp lỗi

    if (statusError) {
      await savedPosts.loadStatus(postId, true);
      return;
    }

    const result =
      await savedPosts.toggleSaved(postId);

    if (!mounted.current) return;

    if (!result.success) {
      if (result.code === "UNAUTHORIZED") {
        openLoginModal();
        return;
      }

      const message =
  result.code === "INTERNAL_ERROR" ||
  result.code === "NETWORK_ERROR"
    ? isSaved
      ? "Không thể bỏ lưu bài đăng. Vui lòng thử lại."
      : "Không thể lưu bài đăng. Vui lòng thử lại."
    : result.message;

toast({
  type: "error",
  message,
});

      return;
    }

    toast({
      type: "success",
      message: result.data.isSaved
        ? "Đã lưu bài đăng."
        : "Đã bỏ lưu bài đăng.",
    });
  }

  // Nội dung mô tả nút theo trạng thái

  const label = !savedPosts
    ? "Chức năng lưu bài chưa được kết nối."
    : pending
      ? "Đang xử lý..."
      : statusError
        ? "Thử lại kiểm tra trạng thái lưu bài"
        : isSaved
          ? "Bỏ lưu bài đăng"
          : "Lưu bài đăng";

  // Sử dụng màu và style của Design System

  const baseClass =
    "inline-flex items-center justify-center gap-2 transition-colors " +
    "focus-visible:outline-none focus-visible:ring-2 " +
    "focus-visible:ring-primary focus-visible:ring-offset-2 " +
    "disabled:cursor-not-allowed disabled:opacity-60";

  const variantClass = variant === "icon"
    ? "size-9 shrink-0 rounded-full bg-card shadow-sm"
    : "rounded-button border border-border bg-card px-5 py-2.5 " +
      "font-sans text-sm font-bold";

  const colorClass = isSaved
    ? "text-primary hover:bg-primary-soft"
    : "text-text hover:bg-primary-soft";

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        disabled={!savedPosts || pending}
        aria-label={label}
        title={
          statusError
            ? entry?.error ?? label
            : label
        }
        aria-pressed={entry?.isSaved ?? undefined}
        aria-busy={pending}
        className={`
          ${baseClass}
          ${variantClass}
          ${colorClass}
          ${className}
        `}
      >
        {pending ? (
          <LoaderCircle
            size={18}
            className="animate-spin"
            aria-hidden="true"
          />
        ) : statusError ? (
          <RefreshCw
            size={18}
            aria-hidden="true"
          />
        ) : (
          <Bookmark
            size={18}
            fill={isSaved ? "currentColor" : "none"}
            aria-hidden="true"
          />
        )}

        {variant === "button" && (
            <span>
            {pending
                ? "Đang xử lý..."
                : statusError
                    ? "Thử lại"
                    : isSaved
                        ? "Đã lưu"
                        : "Lưu bài"}
            </span>
        )}
      </button>

      <LoginRequiredModal
        isOpen={loginRequired}
        onClose={() => setLoginRequired(false)}
        returnTo={returnTo}
      />
    </>
  );
}