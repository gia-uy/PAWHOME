import { notFound } from "next/navigation";

import StatusPreviewClient
  from "./StatusPreviewClient";

export const dynamic = "force-dynamic";

export default function StatusPreviewPage() {
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }

  return <StatusPreviewClient />;
}