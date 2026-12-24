"use client";

import { AuthGuard } from "@/components/auth/AuthGuard";
import { ProfileWorkspace } from "@/components/layout/ProfileWorkspace";
import MyPostsView from "@/components/posts/MyPostsView";
import { ownerPostService } from "@/services/postOwnerService";

export default function MyPostsPage() {
  return (
    <AuthGuard>
      <ProfileWorkspace active="my-posts">
        <MyPostsView service={ownerPostService} />
      </ProfileWorkspace>
    </AuthGuard>
  );
}