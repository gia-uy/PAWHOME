"use client";

import { useParams } from "next/navigation";
import { AuthGuard } from "@/components/auth/AuthGuard";
import EditPostView from "@/components/posts/EditPostView";
import { ownerPostService } from "@/services/postOwnerService";

export default function EditPostPage() {
  const { id } = useParams<{ id: string }>();

  return (
    <AuthGuard>
      <EditPostView
        postId={id}
        service={ownerPostService}
      />
    </AuthGuard>
  );
}