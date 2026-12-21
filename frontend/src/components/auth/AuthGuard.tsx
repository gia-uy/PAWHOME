"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

export function AuthGuard({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      const current = window.location.pathname + window.location.search;
      router.replace(`/login?returnTo=${encodeURIComponent(current)}`);
    }
  }, [isAuthenticated, isLoading, router]);
  if (isLoading || !isAuthenticated) return <p role="status" className="p-6 text-center text-text-muted">Đang kiểm tra phiên đăng nhập…</p>;
  return children;
}

export function AdminGuard({ children }: { children: ReactNode }) {
  const { user, isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      const current = window.location.pathname + window.location.search;
      router.replace(`/login?returnTo=${encodeURIComponent(current)}`);
    }
  }, [isAuthenticated, isLoading, router]);
  if (isLoading || !isAuthenticated) return <p role="status" className="p-6 text-center text-text-muted">Đang kiểm tra quyền truy cập…</p>;
  if (user?.role !== "admin") return <div role="alert" className="mx-auto max-w-3xl p-6"><h1 className="font-heading text-2xl font-bold">Không có quyền truy cập</h1><p>Trang này chỉ dành cho quản trị viên.</p></div>;
  return children;
}
