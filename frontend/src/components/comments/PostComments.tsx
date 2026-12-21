"use client";

import { useAuth } from "@/context/AuthContext";
import { CommentSection } from "@/components/comments/CommentSection";
import { commentService } from "@/services/commentService";

export function PostComments({
  postId,
  initialCommentCount,
}: {
  postId: string;
  initialCommentCount: number;
}) {
  const { user, isAuthenticated, isLoading } = useAuth();

  return (
    <CommentSection
      key={postId}
      postId={postId}
      initialCommentCount={initialCommentCount}
      service={commentService}
      viewerId={isAuthenticated ? user?._id ?? null : null}
      isAuthLoading={isLoading}
    />
  );
}