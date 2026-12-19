import { notFound } from "next/navigation";

import ContactPreviewClient from "./ContactPreviewClient";

export const dynamic = "force-dynamic";

export default function ContactPreviewPage() {
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }

  return <ContactPreviewClient />;
}