"use client";

/**
 * PawHome - Post detail action integration
 * TV1-10 (Uy).
 *
 * Reuses the existing chat and report modules.
 */

import { useAuth } from "@/context/AuthContext";
import { ContactButton } from "./ContactButton";
import { ReportButton } from "@/components/reports/ReportButton";
import { openConversation } from "@/services/chatService";

type PostDetailActionProps = {
  postId: string;
  authorId: string;
};

export function PostContactAction({
  postId,
  authorId,
}: PostDetailActionProps) {
  const auth = useAuth();

  const viewerId = auth.isAuthenticated
    ? auth.user?._id ?? null
    : null;

  if (
    viewerId &&
    viewerId.toLowerCase() === authorId.toLowerCase()
  ) {
    return null;
  }

  return (
    <ContactButton
      postId={postId}
      authorId={authorId}
      viewerId={viewerId}
      isAuthLoading={auth.isLoading}
      openConversation={openConversation}
    />
  );
}

export function PostReportAction({
  postId,
  authorId,
}: PostDetailActionProps) {
  const auth = useAuth();

  if (auth.isLoading) {
    return null;
  }

  const viewerId = auth.isAuthenticated
    ? auth.user?._id ?? null
    : null;

  if (
    viewerId &&
    viewerId.toLowerCase() === authorId.toLowerCase()
  ) {
    return null;
  }

  return (
    <div className="w-full [&>button]:w-full [&>button]:rounded-full">
      <ReportButton postId={postId} />
    </div>
  );
}