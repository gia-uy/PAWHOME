"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  Bookmark,
  ChevronDown,
  ChevronRight,
  Menu,
  MessageCircle,
  Plus,
  Search,
  X,
} from "lucide-react";

import Avatar from "@/components/ui/Avatar";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/ToastProvider";
import type { LayoutUserProfile } from "./layoutAuth.types";
import AccountBottomSheet from "./AccountBottomSheet";

export type HeaderUser = Pick<
  LayoutUserProfile,
  "_id" | "name" | "avatarUrl" | "role"
> & { email?: string };

export type HeaderProps = {
  onSearchClick?: () => void;
  isLoading?: boolean;
  unreadCount?: number;
  savedCount?: number;
} & (
  | {
      user: HeaderUser;
      onLogout: () => void | Promise<void>;
      onReportsClick: () => void;
      onChangePasswordClick: () => void;
    }
  | {
      user?: null;
      onLogout?: never;
      onReportsClick?: never;
      onChangePasswordClick?: never;
    }
);

const navigationItems = [
  { label: "Trang chủ", href: "/" },
  { label: "Thất lạc", href: "/lost" },
  { label: "Tìm chủ", href: "/found" },
  { label: "Nhận nuôi", href: "/adoption" },
  { label: "Giới thiệu & hướng dẫn", href: "/about" },
];

function isActiveRoute(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function CountBadge({ count }: { count: number }) {
  if (count <= 0) return null;

  return (
    <span className="absolute -right-0.5 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-card bg-primary-dark px-1 font-sans text-[10px] font-bold text-white">
      {count > 99 ? "99+" : count}
    </span>
  );
}

export default function Header(props: HeaderProps) {
  const user = props.isLoading ? null : props.user ?? null;
  const isLoading = props.isLoading ?? false;
  const unreadCount = props.unreadCount ?? 0;
  const savedCount = props.savedCount ?? 0;
  const { toast } = useToast();
  const onSearchClick = props.onSearchClick;

  const pathname = usePathname();

  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [desktopAccountOpen, setDesktopAccountOpen] = useState(false);
  const [desktopLogoutOpen, setDesktopLogoutOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const desktopAccountRef = useRef<HTMLDivElement>(null);

useEffect(() => {
  if (!desktopAccountOpen) return;

  function handleOutside(event: Event) {
    if (
      event.target instanceof Node &&
      !desktopAccountRef.current?.contains(event.target)
    ) {
      setDesktopAccountOpen(false);
    }
  }

  document.addEventListener("pointerdown", handleOutside);
  document.addEventListener("focusin", handleOutside);

  return () => {
    document.removeEventListener("pointerdown", handleOutside);
    document.removeEventListener("focusin", handleOutside);
  };
}, [desktopAccountOpen]);

  const handleDesktopLogout = async () => {
    if (!props.user) return;
    setIsLoggingOut(true);
    try {
      await props.onLogout();
      setDesktopLogoutOpen(false);
      setDesktopAccountOpen(false);
    } catch {
      toast({ message: "Đăng xuất thất bại. Vui lòng thử lại.", type: "error" });
    } finally {
      setIsLoggingOut(false);
    }
  };

  const closeMenu = () => setMenuOpen(false);

  const renderNavigation = (mobile = false) => (
    <nav
      aria-label="Điều hướng chính"
      className={
        mobile
    ? "flex flex-col gap-1"
    : "hidden min-w-0 flex-1 grid-cols-5 items-center rounded-full bg-secondary-soft p-1.5 xl:grid"
}
    >
      {navigationItems.map((item) => {
        const active = isActiveRoute(pathname, item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            onClick={mobile ? closeMenu : undefined}
            className={`
              whitespace-nowrap rounded-full font-sans font-bold
                transition-colors
                ${mobile ? "" : "flex w-full min-w-0 items-center justify-center text-center"}
              ${
                mobile
                  ? "px-4 py-3 text-sm"
                  : "px-3 py-2 text-[13px] 2xl:px-4 2xl:text-[15px]"
              }
              ${
                active
                  ? "bg-primary-dark text-white"
                  : "text-text hover:bg-white/70"
              }
            `}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <header className="relative z-40 w-full border-b border-border bg-background">
      <div className="mx-auto flex min-h-[72px] max-w-[1440px] items-center justify-between gap-2 px-4 py-3 sm:gap-3 sm:px-6 xl:min-h-[85px] xl:justify-start xl:gap-4 min-[1440px]:gap-6 min-[1440px]:px-20 min-[1440px]:py-[18px]">

        {/* Logo */}
        <Link
          href="/"
          aria-label="PawHome - Trang chủ"
          className="shrink-0"
        >
          <Image
            src="/images/logo/logo.svg"
            alt="PawHome"
            width={190}
            height={40}
            priority
            className="h-7 w-[120px] object-contain sm:h-10 sm:w-[160px] xl:w-[180px]"
          />
        </Link>

        {/* Desktop Navigation */}
        {renderNavigation()}

        {/* Search */}
        <button
          type="button"
          onClick={onSearchClick}
          disabled={!onSearchClick}
          aria-label="Tìm kiếm"
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-white transition-colors hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Search size={19} aria-hidden="true" />
        </button>

        {/* User Actions */}
        {isLoading ? (
          <span role="status" className="shrink-0 font-sans text-xs text-text-muted sm:text-sm">
            <span className="xl:hidden">Đang tải...</span>
            <span className="hidden xl:inline">Đang kiểm tra phiên...</span>
          </span>
        ) : user ? (
          <>
            {/* Desktop User Actions */}
            <div className="hidden shrink-0 items-center gap-3 xl:flex">

              <Link
                href="/messages"
                aria-label={`Tin nhắn, ${unreadCount} chưa đọc`}
                className="relative flex size-[46px] items-center justify-center"
              >
                <span className="flex size-[42px] items-center justify-center rounded-full bg-secondary-soft text-primary-dark transition-colors hover:bg-secondary">
                  <MessageCircle size={18} />
                </span>
                <CountBadge count={unreadCount} />
              </Link>

              <Link
                href="/saved"
                aria-label={`Bài viết đã lưu, ${savedCount} mục`}
                className="relative flex size-[46px] items-center justify-center"
              >
                <span className="flex size-[42px] items-center justify-center rounded-full bg-secondary-soft text-primary-dark transition-colors hover:bg-secondary">
                  <Bookmark size={18} />
                </span>
                <CountBadge count={savedCount} />
              </Link>

              <Link
                href="/posts/create"
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full bg-primary-dark px-5 py-[11px] font-sans text-sm font-semibold text-white transition-colors hover:bg-primary"
              >
                <Plus size={18} />
                Đăng bài
              </Link>

              <div
                ref={desktopAccountRef}
                className="relative"
                onKeyDown={(event) => {
                if (event.key === "Escape") {
                    setDesktopAccountOpen(false);
                }
                }}
                >
                <button
                  type="button"
                  aria-label="Mở menu tài khoản"
                  aria-expanded={desktopAccountOpen}
                  onClick={() => setDesktopAccountOpen((previous) => !previous)}
                  className="flex shrink-0 items-center gap-2 rounded-full"
                >
                  <Avatar name={user.name} src={user.avatarUrl} size="md" />
                  <ChevronDown size={16} />
                </button>

                {desktopAccountOpen && (
                  <nav
                    aria-label="Menu tài khoản"
                    className="absolute right-0 top-full z-50 mt-2 flex w-56 flex-col gap-1 rounded-card border border-border bg-card p-2 shadow-lg"
                  >
                    {[
                      { label: "Trang cá nhân", href: "/profile#thong-tin" },
                      { label: "Bài đăng của tôi", href: "/my-posts" },
                      { label: "Bài viết đã lưu", href: "/saved" },
                      ...(user.role === "admin" ? [{ label: "Quản trị", href: "/admin/users" }] : []),
                    ].map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={(event) => {
  setDesktopAccountOpen(false);

  if (
    item.href === "/profile#thong-tin" &&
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
                        className="rounded-xl px-3 py-2 text-sm text-text hover:bg-primary-soft"
                      >
                        {item.label}
                      </Link>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        setDesktopAccountOpen(false);
                        props.onReportsClick?.();
                      }}
                      className="rounded-xl px-3 py-2 text-left text-sm text-text hover:bg-primary-soft"
                    >
                      Báo cáo của tôi
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDesktopAccountOpen(false);
                        props.onChangePasswordClick?.();
                      }}
                      className="rounded-xl px-3 py-2 text-left text-sm text-text hover:bg-primary-soft"
                    >
                      Đổi mật khẩu
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDesktopAccountOpen(false);
                        setDesktopLogoutOpen(true);
                      }}
                      className="rounded-xl px-3 py-2 text-left text-sm text-danger hover:bg-danger/5"
                    >
                      Đăng xuất
                    </button>
                  </nav>
                )}
              </div>
            </div>

            {/* Tablet / Mobile Avatar */}
            <button
              type="button"
              onClick={() => {
                closeMenu();
                setAccountOpen(true);
              }}
              aria-label="Mở menu tài khoản"
              aria-haspopup="dialog"
              className="shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary xl:hidden"
            >
              <Avatar
                name={user.name}
                src={user.avatarUrl}
                size="md"
              />
            </button>
          </>
        ) : (
          <>
            {/* Desktop Guest */}
            <div className="hidden shrink-0 items-center gap-3 xl:flex">
              <Link
                href="/login"
                className="rounded-full border-[1.5px] border-text px-5 py-[11px] font-sans text-sm font-semibold text-text transition-colors hover:bg-primary-soft"
              >
                Đăng nhập
              </Link>

              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-full bg-primary-dark py-[6px] pl-5 pr-[6px] font-sans text-sm font-semibold text-white transition-colors hover:bg-primary"
              >
                Đăng ký
                <span className="flex size-[26px] items-center justify-center rounded-full bg-white text-primary-dark">
                  <ChevronRight size={17} />
                </span>
              </Link>
            </div>
          </>
        )}

        {/* Tablet / Mobile Menu */}
        <button
  type="button"
  onClick={() => setMenuOpen((previous) => !previous)}
  aria-label={menuOpen ? "Đóng menu" : "Mở menu"}
  aria-expanded={menuOpen}
  aria-controls="responsive-navigation"
  className="flex size-10 shrink-0 items-center justify-center rounded-full text-text transition-colors hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary xl:hidden"
>
  {menuOpen ? <X size={22} /> : <Menu size={22} />}
</button>
      </div>

      {/* Responsive Dropdown Navigation */}
      {menuOpen && (
        <div
          id="responsive-navigation"
          className="absolute inset-x-0 top-full z-50 border-b border-border bg-card px-4 py-4 shadow-lg sm:px-6 xl:hidden"
        >
          {renderNavigation(true)}

          {/* User Mobile / Tablet Actions */}
          {user && (
            <div className="mt-3 flex flex-col gap-1 border-t border-border pt-3">
              <Link
                href="/messages"
                onClick={closeMenu}
                className="flex items-center gap-3 rounded-xl px-4 py-3 font-sans text-sm font-medium text-text hover:bg-primary-soft"
              >
                <MessageCircle size={19} />
                Tin nhắn
                <span className="relative ml-auto inline-flex h-[18px] min-w-[20px]">
                  {unreadCount > 0 ? (
                    <CountBadge count={unreadCount} />
                  ) : null}
                </span>
              </Link>

              <Link
                href="/saved"
                onClick={closeMenu}
                className="flex items-center gap-3 rounded-xl px-4 py-3 font-sans text-sm font-medium text-text hover:bg-primary-soft"
              >
                <Bookmark size={19} />
                Bài viết đã lưu
              </Link>

              <Link
                href="/posts/create"
                onClick={closeMenu}
                className="flex items-center gap-3 rounded-xl bg-primary-dark px-4 py-3 font-sans text-sm font-semibold text-white hover:bg-primary"
              >
                <Plus size={19} />
                Đăng bài
              </Link>
            </div>
          )}

          {isLoading && (
            <p role="status" className="mt-3 px-4 py-2 text-sm text-text-muted">
              Đang kiểm tra phiên...
            </p>
          )}

          {/* Guest Mobile / Tablet Actions */}
          {!user && !isLoading && (
            <div className="mt-3 flex gap-2 border-t border-border pt-3">
              <Link
                href="/login"
                onClick={closeMenu}
                className="flex-1 rounded-full border border-border px-4 py-2.5 text-center font-sans text-sm font-semibold text-text"
              >
                Đăng nhập
              </Link>

              <Link
                href="/register"
                onClick={closeMenu}
                className="flex-1 rounded-full bg-primary-dark px-4 py-2.5 text-center font-sans text-sm font-semibold text-white"
              >
                Đăng ký
              </Link>
            </div>
          )}
        </div>
      )}

      
{/* Account Bottom Sheet */}
{props.user && !isLoading && (
  <AccountBottomSheet
    isOpen={accountOpen}
    onClose={() => setAccountOpen(false)}
    user={{
      name: props.user.name,
      email: props.user.email,
      avatarUrl: props.user.avatarUrl,
      role: props.user.role,
    }}
    onLogout={props.onLogout}
    onReportsClick={props.onReportsClick}
    onChangePasswordClick={props.onChangePasswordClick}
  />
)}

      <ConfirmDialog
        isOpen={desktopLogoutOpen && !isLoading && user !== null}
        onClose={() => setDesktopLogoutOpen(false)}
        title="Xác nhận đăng xuất"
        message="Bạn có chắc chắn muốn đăng xuất khỏi tài khoản PawHome?"
        confirmLabel="Đăng xuất"
        cancelLabel="Ở lại"
        onConfirm={handleDesktopLogout}
        isLoading={isLoggingOut}
      />
    </header>
  );
}
