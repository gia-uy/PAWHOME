
import { notFound } from "next/navigation";

import { getServerPostById } from "@/services/postServerService";

import { PostDetailView } from "@/components/posts/PostDetailView";

export const dynamic = "force-dynamic";

interface PostDetailPageProps {
  params: Promise<{ id: string }>;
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

    throw new Error("Không thể tải chi tiết bài đăng.");
  }

  return <PostDetailView post={result.data} />;
}
