import { Suspense } from "react";
import { PostListPage } from "@/components/posts";
import { LoadingSpinner } from "@/components/ui";

export default function LatestPostsSection() {
  return (
    <Suspense fallback={<LoadingSpinner label="Đang tải bài đăng..." />}>
      <PostListPage variant="home" />
    </Suspense>
  );
}
