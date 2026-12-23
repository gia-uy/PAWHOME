"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import {
  Bookmark,
  FileText,
  Flag,
  LogOut,
  ShieldCheck,
  UserRound,
} from "lucide-react";

import { Avatar } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";

import styles from "@/components/remaining/ProfilePreview.module.css";

type ProfileSection =
  | "information"
  | "my-posts"
  | "saved"
  | "reports"
  | "password";

type ProfileWorkspaceProps = {
  active: ProfileSection;
  children: ReactNode;
};

const defaultNavClass =
  "flex min-h-11 w-full items-center gap-3 rounded-button px-4 py-3 text-left text-sm transition-colors hover:bg-primary-soft";

function navClass(active: boolean) {
  return active
    ? `${defaultNavClass} border-l-4 border-primary bg-primary-soft font-bold text-primary-dark`
    : `${defaultNavClass} border-l-4 border-transparent text-text`;
}

export function ProfileWorkspace({
  active,
  children,
}: ProfileWorkspaceProps) {
  const auth = useAuth();
  const { user } = auth;

  const inProfile =
    active === "information" ||
    active === "reports" ||
    active === "password";

  function profileHref(hash: string) {
    return inProfile
      ? hash
      : `/profile${hash}`;
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
      <div className={styles.layout}>
        <aside
          aria-label="Tài khoản và điều hướng"
          className="min-w-0 rounded-card border border-border bg-white p-5 md:sticky md:top-6"
        >
          <div className="flex flex-col items-center pb-7 text-center">
            <div className="rounded-full bg-accent p-2">
              <Avatar
                name={user?.name ?? "Người dùng"}
                src={user?.avatarUrl ?? null}
                size="lg"
              />
            </div>

            <h2 className="mt-3 break-words font-heading text-xl font-bold">
              {user?.name ?? "Hồ sơ của bạn"}
            </h2>

            {user && (
              <p className="mt-1 max-w-full break-all text-sm text-text-muted">
                {user.email}
              </p>
            )}
          </div>

          <nav
            className="space-y-1 border-t border-border pt-5"
            aria-label="Mục hồ sơ"
          >
            <a
              href={profileHref("#thong-tin")}
              className={navClass(
                active === "information",
              )}
              aria-current={
                active === "information"
                  ? "location"
                  : undefined
              }
            >
              <UserRound size={18} aria-hidden="true" />
              Thông tin cá nhân
            </a>

            <Link
              href="/my-posts"
              className={navClass(active === "my-posts")}
              aria-current={
                active === "my-posts"
                  ? "page"
                  : undefined
              }
            >
              <FileText size={18} aria-hidden="true" />
              Bài đăng của tôi
            </Link>

            <Link
              href="/saved"
              className={navClass(active === "saved")}
              aria-current={
                active === "saved"
                  ? "page"
                  : undefined
              }
            >
              <Bookmark size={18} aria-hidden="true" />
              Bài viết đã lưu
            </Link>

            <a
              href={profileHref("#bao-cao")}
              className={navClass(active === "reports")}
              aria-current={
                active === "reports"
                  ? "location"
                  : undefined
              }
            >
              <Flag size={18} aria-hidden="true" />
              Báo cáo của tôi
            </a>

            <a
              href={profileHref("#bao-mat")}
              className={navClass(active === "password")}
              aria-current={
                active === "password"
                  ? "location"
                  : undefined
              }
            >
              <ShieldCheck
                size={18}
                aria-hidden="true"
              />
              Đổi mật khẩu
            </a>

            {auth.isAuthenticated && (
              <button
                type="button"
                className="flex min-h-11 w-full items-center gap-3 rounded-button px-5 py-3 text-left text-sm font-bold text-danger hover:bg-secondary-soft"
                onClick={() => {
                  void auth.logout();
                }}
              >
                <LogOut
                  size={18}
                  aria-hidden="true"
                />
                Đăng xuất
              </button>
            )}
          </nav>
        </aside>

        <div className={styles.content}>
          {children}
        </div>
      </div>
    </div>
  );
}