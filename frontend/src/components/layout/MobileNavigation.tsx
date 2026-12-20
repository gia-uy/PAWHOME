"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  House,
  Search,
  UsersRound,
  Heart,
  Plus,
} from "lucide-react";

import LoginRequiredModal from "@/components/ui/LoginRequiredModal";

interface MobileNavigationProps {
  isAuthenticated: boolean;
  isLoading?: boolean;
}

const navigationItems = [
  {
    label: "Trang chủ",
    href: "/",
    icon: House,
  },
  {
    label: "Thất lạc",
    href: "/lost",
    icon: Search,
  },
  {
    label: "Tìm chủ",
    href: "/found",
    icon: UsersRound,
  },
  {
    label: "Nhận nuôi",
    href: "/adoption",
    icon: Heart,
  },
];

function isActiveRoute(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function MobileNavigation({
  isAuthenticated,
  isLoading = false,
}: MobileNavigationProps) {
  const pathname = usePathname();

  const [loginModalOpen, setLoginModalOpen] = useState(false);

  const renderItem = (
    item: (typeof navigationItems)[number]
  ) => {
    const Icon = item.icon;
    const active = isActiveRoute(pathname, item.href);

    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={`
          flex min-w-0 flex-col items-center justify-center
          gap-1 rounded-xl px-1 py-1
          transition-colors
          ${
            active
              ? "text-primary-dark"
              : "text-text-muted hover:text-primary"
          }
        `}
      >
        <Icon
          size={21}
          strokeWidth={active ? 2.5 : 2}
          aria-hidden="true"
        />

        <span className="whitespace-nowrap font-sans text-[10px] font-semibold sm:text-xs">
          {item.label}
        </span>
      </Link>
    );
  };

  return (
    <>
      <nav
        aria-label="Điều hướng trên điện thoại"
        className="
          fixed inset-x-0 bottom-0 z-40
          border-t border-border
          bg-card/95 shadow-[0_-4px_16px_rgba(0,0,0,0.06)]
          backdrop-blur-md
          pb-[env(safe-area-inset-bottom)]
          md:hidden
        "
      >
        <div className="mx-auto grid h-[68px] max-w-lg grid-cols-5 items-center px-2">

          {/* Trang chủ */}
          {renderItem(navigationItems[0])}

          {/* Thất lạc */}
          {renderItem(navigationItems[1])}

          {/* Đăng bài */}
          {isAuthenticated ? (
            <Link
              href="/posts/create"
              aria-label="Đăng bài"
              aria-current={
                pathname.startsWith("/posts/create")
                  ? "page"
                  : undefined
              }
              className="flex flex-col items-center justify-center gap-1"
            >
              <span className="flex size-11 items-center justify-center rounded-full bg-primary-dark text-white shadow-md transition-colors hover:bg-primary">
                <Plus size={25} strokeWidth={2.5} />
              </span>

              <span className="font-sans text-[10px] font-bold text-primary-dark sm:text-xs">
                Đăng bài
              </span>
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => setLoginModalOpen(true)}
              disabled={isLoading}
              aria-label="Đăng bài - cần đăng nhập"
              className="flex flex-col items-center justify-center gap-1"
            >
              <span className="flex size-11 items-center justify-center rounded-full bg-primary-dark text-white shadow-md">
                <Plus size={25} strokeWidth={2.5} />
              </span>

              <span className="font-sans text-[10px] font-bold text-primary-dark sm:text-xs">
                Đăng bài
              </span>
            </button>
          )}

          {/* Tìm chủ */}
          {renderItem(navigationItems[2])}

          {/* Nhận nuôi */}
          {renderItem(navigationItems[3])}
        </div>
      </nav>

      {/* Guest Login Required */}
      <LoginRequiredModal
        isOpen={loginModalOpen && !isLoading && !isAuthenticated}
        onClose={() => setLoginModalOpen(false)}
        returnTo="/posts/create"
      />
    </>
  );
}
