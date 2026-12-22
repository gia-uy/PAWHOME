
"use client";

import { useState } from "react";

import { PostDetailView } from "@/components/posts/PostDetailView";
import { CommentSection } from "@/components/comments/CommentSection";
import { Button } from "@/components/ui";

import {
  createMockCommentService,
  type MockCommentActor,
} from "@/services/commentMockService";

import { createMockLayoutAuth } from "@/mocks/layout-auth.mock";
import { mockPosts } from "@/mocks/posts.mock";

type PreviewRole = "guest" | "user" | "admin";

function getActor(role: PreviewRole): MockCommentActor | null {
  const user = createMockLayoutAuth(role).user;

  if (!user) return null;

  return {
    _id: user._id,
    name: user.name,
    avatarUrl: user.avatarUrl,
    role: user.role,
  };
}

// Preview-only controller. No real authentication or tokens.
function createPreviewRuntime(
  initialRole: PreviewRole = "guest",
  initialFailure = false,
) {
  let actor = getActor(initialRole);
  let fail = initialFailure;

  const service = createMockCommentService({
    getActor: () => actor,
    shouldFail: () => fail,
  });

  return {
    service,

    setRole(role: PreviewRole) {
      actor = getActor(role);
    },

    setFailure(value: boolean) {
      fail = value;
    },
  };
}

export default function CommentPreviewClient() {
  const [role, setRole] = useState<PreviewRole>("guest");
  const [failure, setFailure] = useState(false);

  const [postIndex, setPostIndex] = useState(0);
  const [revision, setRevision] = useState(0);

  const [runtime, setRuntime] = useState(
    () => createPreviewRuntime(),
  );

  const post = mockPosts[postIndex];
  const viewer = getActor(role);

  function changeRole(nextRole: PreviewRole) {
    runtime.setRole(nextRole);
    setRole(nextRole);
  }

  function resetPreview(nextIndex = postIndex) {
    setRuntime(
      createPreviewRuntime(role, failure),
    );

    setPostIndex(nextIndex);
    setRevision((current) => current + 1);
  }

  if (!post) return null;

  return (
    <>
      {/* Temporary dev/test controls */}
      <div className="mx-auto max-w-[1440px] px-4 pt-5 sm:px-6 lg:px-20">
        <div className="space-y-3 rounded-card border border-primary bg-card p-4">

          <p className="font-heading text-lg font-bold text-text">
            TV1-08 — Comment Preview
          </p>

          <p className="font-sans text-xs text-text-muted">
            Chỉ dùng để kiểm thử cục bộ. Không phải tài khoản
            hoặc chức năng Auth thật.
          </p>

          <div className="flex flex-wrap gap-2">
            {(["guest", "user", "admin"] as const).map(
              (item) => (
                <Button
                  key={item}
                  variant={role === item ? "primary" : "outline"}
                  onClick={() => changeRole(item)}
                >
                  {item === "guest" ? "Guest" : item === "user" ? "User" : "Admin"}
                </Button>
              ),
            )}
          </div>

          <p className="font-sans text-sm text-text">
            Người kiểm thử: {viewer?.name ?? "Chưa đăng nhập"}
          </p>

          <div className="flex flex-wrap gap-2">
            <Button
              variant={postIndex === 0 ? "primary" : "outline"}
              onClick={() => resetPreview(0)}
            >
              Bài 1 — Root / Reply
            </Button>

            <Button
              variant={postIndex === 1 ? "primary" : "outline"}
              onClick={() => resetPreview(1)}
            >
              Bài 2 — Sửa / Xóa thread
            </Button>

            <Button
              variant={postIndex === 2 ? "primary" : "outline"}
              onClick={() => resetPreview(2)}
            >
              Bài 3 — Rỗng
            </Button>
          </div>

          <label className="flex items-center gap-2 font-sans text-sm text-text">
            <input
              type="checkbox"
              checked={failure}
              onChange={(event) => {
                const value = event.target.checked;
                runtime.setFailure(value);
                setFailure(value);
              }}
            />
            Mô phỏng lỗi 500
          </label>

          <Button
            variant="outline"
            onClick={() => resetPreview()}
          >
            Đặt lại dữ liệu kiểm thử
          </Button>

        </div>
      </div>

      <PostDetailView post={post}>
        <CommentSection
          key={`${post._id}-${revision}`}
          postId={post._id}
          initialCommentCount={post.commentCount}
          service={runtime.service}
          viewerId={viewer?._id ?? null}
        />
      </PostDetailView>
    </>
  );
}
