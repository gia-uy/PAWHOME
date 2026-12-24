import { getServerPosts } from "@/services/postServerService";
import type { PostType } from "@/types/post";
import { PostListPage } from "./PostListPage";

interface ServerPostListProps {
  type?: PostType;
  variant?: "home" | "category";
}

export default async function ServerPostList({
  type,
  variant = "category",
}: ServerPostListProps) {
  const initialResult = await getServerPosts(type);

  let initialCounts:
    | Record<"all" | PostType, number>
    | undefined;

  if (variant === "home" && initialResult.success) {
    const [lost, found, adoption] = await Promise.all([
      getServerPosts("lost"),
      getServerPosts("found"),
      getServerPosts("adoption"),
    ]);

    if (lost.success && found.success && adoption.success) {
      initialCounts = {
        all: initialResult.data.total,
        lost: lost.data.total,
        found: found.data.total,
        adoption: adoption.data.total,
      };
    }
  }

  return (
    <PostListPage
      type={type}
      variant={variant}
      initialResult={initialResult}
      initialCounts={initialCounts}
    />
  );
}