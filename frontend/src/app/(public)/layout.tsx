import type { ReactNode } from "react";

import { AuthenticatedMainLayout } from "@/components/auth/AuthenticatedMainLayout";

export default function PublicLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <AuthenticatedMainLayout>
      {children}
    </AuthenticatedMainLayout>
  );
}
