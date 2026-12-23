"use client";

import type { ReactNode } from "react";
import { useRouter } from "next/navigation";

import Header from "./Header";
import Footer from "./Footer";
import MobileNavigation from "./MobileNavigation";
import { CreatePostLinkProvider } from "./CreatePostLink";
import type { LayoutAuthState } from "./layoutAuth.types";
import { useChatNotifications } from "@/hooks/useChatNotifications";

interface MainLayoutProps {
  children: ReactNode;
  auth?: LayoutAuthState;
  unreadCount?: number;
  savedCount?: number;
  onSearchClick?: () => void;
  onReportsClick?: () => void;
  onChangePasswordClick?: () => void;
}

export default function MainLayout({
  children,
  auth,
  unreadCount: unreadCountProp,
  savedCount = 0,
  onSearchClick,
  onReportsClick,
  onChangePasswordClick,
}: MainLayoutProps) {
  const router = useRouter();

  const isLoading = auth?.isLoading ?? false;

  const user =
    !isLoading && auth?.isAuthenticated
      ? auth.user
      : null;

  const isAuthenticated = user !== null;

  const { unreadCount: liveUnreadCount } =
    useChatNotifications();

  const unreadCount =
    unreadCountProp ?? liveUnreadCount;

  const handleLogout = async () => {
    if (!auth) return;

    const result = await auth.logout();

    if (!result.success) {
      throw new Error(result.message);
    }

    router.push("/");
  };

  function openProfileSection(
    section: "bao-cao" | "bao-mat",
  ) {
    if (window.location.pathname === "/profile") {
      window.location.hash = section;
    } else {
      router.push(`/profile#${section}`);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-background pb-[calc(68px+env(safe-area-inset-bottom))] md:pb-0">
      {user ? (
        <Header
          user={user}
          unreadCount={unreadCount}
          savedCount={savedCount}
          onSearchClick={onSearchClick}
          onLogout={handleLogout}
          onReportsClick={
            onReportsClick ??
            (() => openProfileSection("bao-cao"))
          }
          onChangePasswordClick={
            onChangePasswordClick ??
            (() => openProfileSection("bao-mat"))
          }
        />
      ) : (
        <Header
          user={null}
          isLoading={isLoading}
          onSearchClick={onSearchClick}
        />
      )}

      <main className="w-full flex-1">
        <CreatePostLinkProvider
          isAuthenticated={isAuthenticated}
          isLoading={isLoading}
        >
          {children}
        </CreatePostLinkProvider>
      </main>

      <Footer
        isAuthenticated={isAuthenticated}
        isLoading={isLoading}
      />

      <MobileNavigation
        isAuthenticated={isAuthenticated}
        isLoading={isLoading}
      />
    </div>
  );
}