"use client";

import { AuthGuard } from "@/components/auth/AuthGuard";
import MyPostsView from "@/components/posts/MyPostsView";
import { ownerPostService } from "@/services/postOwnerService";

export default function MyPostsPage() {
  return (
    <AuthGuard>
      <MyPostsView service={ownerPostService} />
    </AuthGuard>
  );
}