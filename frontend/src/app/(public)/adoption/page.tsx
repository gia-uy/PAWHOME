import { Suspense } from "react";
import { PostListPage } from "@/components/posts";
import { LoadingSpinner } from "@/components/ui";

export default function Page() {
  return (
    <Suspense fallback={<LoadingSpinner label="Đang tải bài đăng..." />}>
      <PostListPage type="adoption" />
    </Suspense>
  );
}
