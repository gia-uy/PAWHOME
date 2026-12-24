import { notFound } from "next/navigation";
import CommentPreviewClient from "./CommentPreviewClient";

export const dynamic = "force-dynamic";

export default function CommentPreviewPage() {
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }

  return <CommentPreviewClient />;
}
