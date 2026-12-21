"use client";

import type { ReactNode } from "react";
import MainLayout from "@/components/layout/MainLayout";
import { useAuth } from "@/context/AuthContext";

export function AuthenticatedMainLayout({ children }: { children: ReactNode }) {
  const auth = useAuth();
  return <MainLayout auth={auth}>{children}</MainLayout>;
}
