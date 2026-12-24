import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PostComments } from "@/components/comments/PostComments";

import {
  PostContactAction,
  PostReportAction,
} from "@/components/posts/PostDetailActions";

import {
  getServerPostById,
  getServerPostMatches,
} from "@/services/postServerService";

import {
  PostDetailView,
} from "@/components/posts/PostDetailView";

import {
  PostMatchingSection,
} from "@/components/posts/PostMatchingSection";

import type { PostType } from "@/types/post";

export const dynamic = "force-dynamic";

interface PostDetailPageProps {
  params: Promise<{ id: string }>;
}

// Tải kết quả tương đồng độc lập với chi tiết bài.
async function PostMatchingContent({
  postId,
  sourceType,
}: {
  postId: string;
  sourceType: PostType;
}) {
  const result = await getServerPostMatches(postId);

  return (
    <PostMatchingSection
      sourceType={sourceType}
      result={result}
    />
  );
}

export default async function PostDetailPage({
  params,
}: PostDetailPageProps) {
  const { id } = await params;
  const result = await getServerPostById(id);

  if (!result.success) {
    if (
      result.code === "NOT_FOUND" ||
      result.code === "VALIDATION_ERROR"
    ) {
      notFound();
    }

    throw new Error(
      "Không thể tải chi tiết bài đăng."
    );
  }

  const post = result.data;

  return (
    <PostDetailView
  post={post}
  contactAction={
    <PostContactAction
      postId={post._id}
      authorId={post.authorId}
    />
  }
  reportAction={
    <PostReportAction
      postId={post._id}
      authorId={post.authorId}
    />
  }
  matching={
        post.type !== "adoption" ? (
          <Suspense
            fallback={
              <div
                role="status"
                className="rounded-card
                  bg-accent p-6 text-sm
                  text-text-muted"
              >
                Đang tải gợi ý tương đồng...
              </div>
            }
          >
            <PostMatchingContent
              postId={post._id}
              sourceType={post.type}
            />
          </Suspense>
        ) : null
      }
        >
      <PostComments
        postId={post._id}
        initialCommentCount={post.commentCount}
      />
    </PostDetailView>
  );
}