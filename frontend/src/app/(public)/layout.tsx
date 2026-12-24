import type { ReactNode } from "react";
import { AuthenticatedMainLayout } from "@/components/auth/AuthenticatedMainLayout";
import { AuthenticatedSavedPostProvider } from "@/components/saved-posts/AuthenticatedSavedPostProvider";

export default function PublicLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <AuthenticatedMainLayout>
      <AuthenticatedSavedPostProvider>
        {children}
      </AuthenticatedSavedPostProvider>
    </AuthenticatedMainLayout>
  );
}