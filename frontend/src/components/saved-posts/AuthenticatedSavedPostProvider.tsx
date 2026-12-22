"use client";

import type { ReactNode } from "react";
import { useAuth } from "@/context/AuthContext";
import { SavedPostProvider } from "@/context/SavedPostContext";
import { savedPostService } from "@/services/savedPostService";

export function AuthenticatedSavedPostProvider({
  children,
}: {
  children: ReactNode;
}) {
  const { user, isAuthenticated, isLoading } = useAuth();

  return (
    <SavedPostProvider
      service={savedPostService}
      viewerId={isAuthenticated ? user?._id ?? null : null}
      isAuthLoading={isLoading}
    >
      {children}
    </SavedPostProvider>
  );
}