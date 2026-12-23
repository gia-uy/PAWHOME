import { notFound } from "next/navigation";

import AdminContentPreviewClient from
  "./AdminContentPreviewClient";

export const dynamic = "force-dynamic";

export default function AdminContentPreviewPage() {
  // Chỉ cho phép preview trong development.
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }

  return <AdminContentPreviewClient />;
}