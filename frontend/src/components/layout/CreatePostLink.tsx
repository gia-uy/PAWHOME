"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import LoginRequiredModal from "@/components/ui/LoginRequiredModal";

/**
 * UI-only state derived from MainLayout's existing auth adapter.
 * Not an AuthContext, session store, or route/backend authorization mechanism.
 */
type CreatePostLinkState = {
  isAuthenticated: boolean;
  isLoading: boolean;
};

const CreatePostLinkContext = createContext<CreatePostLinkState>({
  isAuthenticated: false,
  isLoading: false,
});

export function CreatePostLinkProvider({
  children,
  isAuthenticated,
  isLoading,
}: CreatePostLinkState & { children: ReactNode }) {
  return (
    <CreatePostLinkContext.Provider value={{ isAuthenticated, isLoading }}>
      {children}
    </CreatePostLinkContext.Provider>
  );
}

export default function CreatePostLink({ className, label = "Đăng bài" }: { className: string; label?: string }) {
  const { isAuthenticated, isLoading } = useContext(CreatePostLinkContext);
  const [isOpen, setIsOpen] = useState(false);

  const content = (
    <>
      <Plus size={19} aria-hidden="true" />
      {label}
    </>
  );

  if (isAuthenticated && !isLoading) {
    return <Link href="/posts/create" className={className}>{content}</Link>;
  }

  return (
    <>
      <button
        type="button"
        className={className}
        disabled={isLoading}
        onClick={() => setIsOpen(true)}
      >
        {content}
      </button>
      <LoginRequiredModal
        isOpen={isOpen && !isLoading && !isAuthenticated}
        onClose={() => setIsOpen(false)}
        returnTo="/posts/create"
      />
    </>
  );
}
