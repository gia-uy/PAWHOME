import { notFound } from "next/navigation";

import SavedPreviewClient from "./SavedPreviewClient";

export const dynamic = "force-dynamic";

export default function SavedPreviewPage() {
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }

  return <SavedPreviewClient />;
}