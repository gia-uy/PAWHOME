"use client";

import { useState } from "react";

import {
  Button,
  Select,
} from "@/components/ui";

import { PostCard } from "@/components/posts/PostCard";

import { PostDetailView } from "@/components/posts/PostDetailView";

import SavedPostsView from "@/components/saved-posts/SavedPostsView";

import { SavedPostProvider } from "@/context/SavedPostContext";

import { mockPosts } from "@/mocks/posts.mock";

import {
  createMockSavedPostService,
  type MockSavedPostActor,
} from "@/services/savedPostMockService";

type PreviewRole =
  | "guest"
  | "user1"
  | "user2"
  | "admin";

// Các tài khoản dùng riêng để kiểm thử

const actors: Record<
  PreviewRole,
  MockSavedPostActor | null
> = {
  guest: null,

  user1: {
    _id: "100000000000000000000001",
    role: "user",
  },

  user2: {
    _id: "100000000000000000000002",
    role: "user",
  },

  admin: {
    _id: "1000000000000000000000ff",
    role: "admin",
  },
};

const roleLabels: Record<PreviewRole, string> = {
  guest: "Guest",
  user1: "User 1 — Ngọc Anh",
  user2: "User 2 — Gia Huy",
  admin: "Admin",
};

// Mock Service được giữ nguyên khi chuyển tài khoản

function createPreviewRuntime(
  initialRole: PreviewRole = "guest",
  initialFailure = false,
) {
  let actor = actors[initialRole];
  let failure = initialFailure;

  const service = createMockSavedPostService({
    getActor: () => actor,
    shouldFail: () => failure,
  });

  return {
    service,

    setRole(role: PreviewRole) {
      actor = actors[role];
    },

    setFailure(value: boolean) {
      failure = value;
    },
  };
}

export default function SavedPreviewClient() {
  const [role, setRole] =
    useState<PreviewRole>("guest");

  const [failure, setFailure] = useState(false);

  const [postId, setPostId] = useState(
    mockPosts[0]?._id ?? ""
  );

  const [pageSize, setPageSize] = useState(12);

  const [version, setVersion] = useState(0);

  const [runtime, setRuntime] = useState(
    () => createPreviewRuntime(),
  );

  const viewer = actors[role];

  const post = mockPosts.find(
    (item) => item._id === postId
  );

  // Chuyển tài khoản kiểm thử

  function changeRole(nextRole: PreviewRole) {
    runtime.setRole(nextRole);
    setRole(nextRole);
  }

  // Bật hoặc tắt lỗi giả lập

  function changeFailure(value: boolean) {
    runtime.setFailure(value);
    setFailure(value);
  }

  // Xóa cache giao diện nhưng giữ dữ liệu Mock Service

  function reloadPreview() {
    setVersion((value) => value + 1);
  }

  // Khôi phục dữ liệu Mock ban đầu

  function resetPreview() {
    runtime.setFailure(false);
    setFailure(false);

    setRuntime(createPreviewRuntime(role));

    reloadPreview();
  }

  if (!post) return null;

  return (
    <>
      {/* Bảng điều khiển kiểm thử */}

      <section
        className="
          mx-auto max-w-[1440px]
          px-4 pt-5 sm:px-6 lg:px-20
        "
      >
        <div
          className="
            space-y-4 rounded-card
            border border-primary bg-card p-4
          "
        >
          <h1 className="font-heading text-lg font-bold text-text">
            TV1-09 — SavedPosts Preview
          </h1>

          <p className="font-sans text-sm text-text-muted">
            Chỉ dùng để kiểm thử cục bộ.
            Không sử dụng tài khoản hoặc cơ sở dữ liệu thật.
          </p>

          {/* Chọn tài khoản */}

          <div className="flex flex-wrap gap-2">
            {(Object.keys(actors) as PreviewRole[]).map(
              (item) => (
                <Button
                  key={item}
                  variant={
                    role === item
                      ? "primary"
                      : "outline"
                  }
                  onClick={() => changeRole(item)}
                >
                  {roleLabels[item]}
                </Button>
              ),
            )}
          </div>

          {/* Chọn bài đăng và kích thước trang */}

          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Bài đăng kiểm thử"
              value={postId}
              onChange={(event) =>
                setPostId(event.target.value)
              }
              options={mockPosts.map((item) => ({
                value: item._id,
                label: item.title,
              }))}
            />

            <Select
              label="Phân trang kiểm thử"
              value={String(pageSize)}
              onChange={(event) =>
                setPageSize(Number(event.target.value))
              }
              options={[
                {
                  value: "12",
                  label: "12 bài/trang (mặc định)",
                },
                {
                  value: "1",
                  label: "1 bài/trang (kiểm thử)",
                },
              ]}
            />
          </div>

          {/* Mô phỏng lỗi API */}

          <label className="flex items-center gap-2 font-sans text-sm text-text">
            <input
              type="checkbox"
              checked={failure}
              onChange={(event) =>
                changeFailure(event.target.checked)
              }
            />

            Mô phỏng lỗi 500
          </label>

          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={reloadPreview}
            >
              Tải lại giao diện, giữ dữ liệu
            </Button>

            <Button
              variant="outline"
              onClick={resetPreview}
            >
              Đặt lại dữ liệu kiểm thử
            </Button>
          </div>
        </div>
      </section>

      {/* Các component sử dụng chung SavedPostContext */}

      <SavedPostProvider
        key={version}
        viewerId={viewer?._id ?? null}
        service={runtime.service}
      >
        {/* Kiểm thử PostCard */}

        <section
          className="
            mx-auto max-w-[1440px]
            px-4 pt-6 sm:px-6 lg:px-20
          "
        >
          <h2 className="mb-3 font-heading text-xl font-bold text-text">
            PostCard kiểm thử
          </h2>

          <div className="w-full max-w-sm">
            <PostCard post={post} />
          </div>
        </section>

        {/* Kiểm thử trang chi tiết */}

        <PostDetailView post={post} />

        {/* Kiểm thử danh sách đã lưu */}

        <SavedPostsView pageSize={pageSize} />

      </SavedPostProvider>
    </>
  );
}