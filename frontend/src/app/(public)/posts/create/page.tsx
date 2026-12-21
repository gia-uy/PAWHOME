"use client";

import { useRouter } from "next/navigation";
import { AuthGuard } from "@/components/auth/AuthGuard";
import CreatePostView from "@/components/posts/CreatePostView";
import { ownerPostService } from "@/services/postOwnerService";

export default function CreatePostPage() {
  const router = useRouter();

  return (
    <AuthGuard>
      <CreatePostView
        service={ownerPostService}
        onCancel={() => router.push("/my-posts")}
      />
    </AuthGuard>
  );
}