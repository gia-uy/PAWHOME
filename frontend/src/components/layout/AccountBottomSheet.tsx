"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bookmark,
  FileText,
  Flag,
  LockKeyhole,
  LogOut,
  MessageCircle,
  UserRound,
  X,
  ChevronRight,
} from "lucide-react";

import Avatar from "@/components/ui/Avatar";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/ToastProvider";

export interface AccountBottomSheetUser {
  name: string;
  email?: string;
  avatarUrl?: string | null;
  role: "user" | "admin";
}

export interface AccountBottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  user: AccountBottomSheetUser;
  onLogout: () => void | Promise<void>;
  onReportsClick: () => void;
  onChangePasswordClick: () => void;
}

const navigationItems = [
  {
    label: "Thông tin cá nhân",
    href: "/profile",
    icon: UserRound,
  },
  {
    label: "Bài đăng của tôi",
    href: "/my-posts",
    icon: FileText,
  },
  {
    label: "Bài viết đã lưu",
    href: "/saved",
    icon: Bookmark,
  },
  {
    label: "Tin nhắn",
    href: "/messages",
    icon: MessageCircle,
  },
];

export default function AccountBottomSheet({
  isOpen,
  onClose,
  user,
  onLogout,
  onReportsClick,
  onChangePasswordClick,
}: AccountBottomSheetProps) {
  const pathname = usePathname();
  const titleId = useId();
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const { toast } = useToast();

  
// Lock body scroll while the sheet is open
useEffect(() => {
  if (!isOpen) return;

  const previousOverflow = document.body.style.overflow;
  document.body.style.overflow = "hidden";

  return () => {
    document.body.style.overflow = previousOverflow;
  };
}, [isOpen]);

// Handle Escape key
useEffect(() => {
  if (!isOpen) return;

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape" && !confirmLogout) {
      onClose();
    }
  };

  document.addEventListener("keydown", handleKeyDown);

  return () => {
    document.removeEventListener("keydown", handleKeyDown);
  };
}, [isOpen, onClose, confirmLogout]);


  const closeSheet = () => {
    setConfirmLogout(false);
    onClose();
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);

    try {
      await onLogout();

      setConfirmLogout(false);
      onClose();
    } catch {
      toast({
        message: "Đăng xuất thất bại. Vui lòng thử lại.",
        type: "error",
      });
    } finally {
      setIsLoggingOut(false);
    }
  };

  const handleAction = (callback: () => void) => {
    callback();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Đóng menu tài khoản"
        onClick={closeSheet}
        className="fixed inset-0 z-50 cursor-default bg-black/40"
      />

      {/* Account Bottom Sheet */}
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="
          fixed inset-x-0 bottom-0 z-[51]
          max-h-[85dvh] overflow-y-auto
          rounded-t-[24px] bg-card
          px-5 pb-[calc(20px+env(safe-area-inset-bottom))]
          pt-3 shadow-2xl
          sm:inset-x-auto sm:left-1/2
          sm:w-full sm:max-w-lg
          sm:-translate-x-1/2
          sm:rounded-[24px] sm:bottom-4
        "
      >
        {/* Handle */}
        <div className="mb-4 flex justify-center">
          <span className="h-1 w-10 rounded-full bg-border" />
        </div>

        {/* Heading */}
        <div className="mb-5 flex items-center justify-between">
          <h2
            id={titleId}
            className="font-heading text-h3 text-text"
          >
            Tài khoản của tôi
          </h2>

          <button
            type="button"
            onClick={closeSheet}
            aria-label="Đóng"
            className="rounded-full p-2 text-text-muted hover:bg-primary-soft"
          >
            <X size={20} />
          </button>
        </div>

        {/* User Information */}
        <Link
          href="/profile#thong-tin"
            onClick={(event) => {
  onClose();

  if (
    pathname === "/profile" &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.shiftKey &&
    !event.altKey
  ) {
    event.preventDefault();
    window.location.hash = "thong-tin";
  }
}}
          className="mb-4 flex items-center gap-3 rounded-card bg-primary-soft/60 p-3"
        >
          <Avatar
            name={user.name}
            src={user.avatarUrl}
            size="lg"
          />

          <div className="min-w-0 flex-1">
            <p className="truncate font-heading font-bold text-text">
              {user.name}
            </p>

            {user.email && (
              <p className="truncate font-sans text-xs text-text-muted">
                {user.email}
              </p>
            )}

            <p className="mt-1 font-sans text-xs font-semibold text-primary-dark">
              Xem thông tin cá nhân
            </p>
          </div>

          <ChevronRight
            size={18}
            className="shrink-0 text-text-muted"
          />
        </Link>

        {/* Navigation */}
        <nav
          aria-label="Quản lý tài khoản"
          className="flex flex-col gap-1"
        >
          {navigationItems.map((item) => {
            const Icon = item.icon;

            const active =
              pathname === item.href ||
              pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={(event) => {
  onClose();

  if (
    item.href === "/profile" &&
    pathname === "/profile" &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.shiftKey &&
    !event.altKey
  ) {
    event.preventDefault();
    window.location.hash = "thong-tin";
  }
}}
                aria-current={active ? "page" : undefined}
                className={`
                  flex min-h-12 items-center gap-3
                  rounded-xl px-3 py-3
                  font-sans text-sm font-medium
                  transition-colors
                  ${
                    active
                      ? "bg-primary-dark text-white"
                      : "text-text hover:bg-primary-soft"
                  }
                `}
              >
                <Icon size={19} aria-hidden="true" />
                <span className="flex-1">{item.label}</span>
                <ChevronRight size={17} aria-hidden="true" />
              </Link>
            );
          })}

          {user.role === "admin" && (
            <Link
              href="/admin/users"
              onClick={onClose}
              className="flex min-h-12 items-center gap-3 rounded-xl px-3 py-3 font-sans text-sm font-medium text-text hover:bg-primary-soft"
            >
              <UserRound size={19} aria-hidden="true" />
              <span className="flex-1">Quản trị</span>
              <ChevronRight size={17} aria-hidden="true" />
            </Link>
          )}

          {/* Reports */}
          <button
            type="button"
            onClick={() => handleAction(onReportsClick)}
            className="flex min-h-12 items-center gap-3 rounded-xl px-3 py-3 text-left font-sans text-sm font-medium text-text transition-colors hover:bg-primary-soft"
          >
            <Flag size={19} aria-hidden="true" />
            <span className="flex-1">Báo cáo của tôi</span>
            <ChevronRight size={17} aria-hidden="true" />
          </button>

          {/* Change Password */}
          <button
            type="button"
            onClick={() => handleAction(onChangePasswordClick)}
            className="flex min-h-12 items-center gap-3 rounded-xl px-3 py-3 text-left font-sans text-sm font-medium text-text transition-colors hover:bg-primary-soft"
          >
            <LockKeyhole size={19} aria-hidden="true" />
            <span className="flex-1">Đổi mật khẩu</span>
            <ChevronRight size={17} aria-hidden="true" />
          </button>
        </nav>

        {/* Logout */}
        <div className="mt-3 border-t border-border pt-3">
          <button
            type="button"
            onClick={() => setConfirmLogout(true)}
            disabled={isLoggingOut}
            className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 py-3 text-left font-sans text-sm font-semibold text-danger transition-colors hover:bg-danger/5 disabled:opacity-50"
          >
            <LogOut size={19} aria-hidden="true" />
            Đăng xuất
          </button>
        </div>
      </section>

      {/* Logout Confirmation */}
      <ConfirmDialog
        isOpen={confirmLogout}
        onClose={() => setConfirmLogout(false)}
        title="Xác nhận đăng xuất"
        message="Bạn có chắc chắn muốn đăng xuất khỏi tài khoản PawHome?"
        confirmLabel="Đăng xuất"
        cancelLabel="Ở lại"
        onConfirm={handleLogout}
        isLoading={isLoggingOut}
      />
    </>
  );
}
