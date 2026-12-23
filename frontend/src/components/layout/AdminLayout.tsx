"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { AdminGuard } from "@/components/auth/AuthGuard";
import AdminSidebar from "@/components/remaining/AdminSidebar";
import { useAuth } from "@/context/AuthContext";
import styles from "@/components/remaining/AdminUsersFigma.module.css";

export function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const pathname = usePathname();
  const { logout } = useAuth();

  const section = pathname.split("/")[2];

  const active =
    section === "posts" ||
    section === "comments" ||
    section === "reports"
      ? section
      : "users";

  return (
    <AdminGuard>
      <div className={styles.layout}>
        <AdminSidebar
          active={active}
          onLogout={() => {
            void logout();
          }}
        />

        <main className={styles.main}>
          {children}
        </main>
      </div>
    </AdminGuard>
  );
}