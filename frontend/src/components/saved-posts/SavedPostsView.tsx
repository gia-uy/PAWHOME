"use client";

/**
 * PawHome - Saved posts page
 * Contract v1.4, TV1-09 (Uy).
 */

import { useEffect, useState } from "react";
import Link from "next/link";

import {
  Button,
  EmptyState,
  ErrorMessage,
  LoadingSpinner,
  LoginRequiredModal,
  Pagination,
  useToast,
} from "@/components/ui";

import { PostCard } from "@/components/posts/PostCard";
import { useSavedPosts } from "@/context/SavedPostContext";

import type {
  ApiResponse,
  PostType,
} from "@/types/post";

import type {
  SavedPostListResult,
  SavedPostService,
} from "@/types/savedPost";

type FilterType = "all" | PostType;

interface LoadResult {
  service: SavedPostService;
  revision: number;
  attempt: number;
  response: ApiResponse<SavedPostListResult>;
}

const PAGE_SIZE = 12;

const FILTERS: {
  value: FilterType;
  label: string;
}[] = [
  { value: "all", label: "Tất cả" },
  { value: "lost", label: "Thất lạc" },
  { value: "found", label: "Tìm chủ" },
  { value: "adoption", label: "Nhận nuôi" },
];

// Tải qua API phân trang hiện có để bộ lọc
// và số lượng phản ánh toàn bộ danh sách đã lưu.

async function loadSavedPosts(
  service: SavedPostService,
  pageSize: number,
  signal: AbortSignal,
): Promise<ApiResponse<SavedPostListResult>> {
  const first = await service.listSavedPosts(
    {
      page: 1,
      limit: pageSize,
    },
    signal,
  );

  if (!first.success) return first;

  const items = [...first.data.items];

  for (
    let page = 2;
    page <= first.data.totalPages;
    page++
  ) {
    signal.throwIfAborted();

    const next = await service.listSavedPosts(
      {
        page,
        limit: pageSize,
      },
      signal,
    );

    if (!next.success) return next;

    items.push(...next.data.items);
  }

  const uniqueItems = Array.from(
    new Map(
      items.map((item) => [item._id, item]),
    ).values(),
  );

  return {
    ...first,
    data: {
      ...first.data,
      items: uniqueItems,
      total: uniqueItems.length,
      totalPages: Math.ceil(
        uniqueItems.length / pageSize,
      ),
    },
  };
}

// Guest hoặc phiên đăng nhập hết hạn.

function LoginRequiredState() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <EmptyState
        title="Bạn cần đăng nhập"
        description="Đăng nhập để xem danh sách bài viết đã lưu của bạn."
        action={
          <Button onClick={() => setOpen(true)}>
            Đăng nhập
          </Button>
        }
      />

      <LoginRequiredModal
        isOpen={open}
        onClose={() => setOpen(false)}
        returnTo="/saved"
      />
    </>
  );
}

// Danh sách bài viết đã lưu.

function SavedPostsList({
  service,
  revision,
  pageSize,
}: {
  service: SavedPostService;
  revision: number;
  pageSize: number;
}) {
  const { toast } = useToast();

  const [selection, setSelection] = useState<{
    filter: FilterType;
    page: number;
  }>({
    filter: "all",
    page: 1,
  });

  const [attempt, setAttempt] = useState(0);

  const [loaded, setLoaded] =
    useState<LoadResult | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      let response: ApiResponse<SavedPostListResult>;

      try {
        response = await loadSavedPosts(
          service,
          pageSize,
          controller.signal,
        );
      } catch {
        if (controller.signal.aborted) return;

        response = {
          success: false,
          data: null,
          code: "INTERNAL_ERROR",
          message:
            "Không thể tải bài viết đã lưu. Vui lòng thử lại.",
        };
      }

      if (controller.signal.aborted) return;

      if (response.success) {
        const items = response.data.items;

        // Điều chỉnh trang khi bỏ lưu bài cuối.
        setSelection((current) => {
          const count = items.filter(
            (item) =>
              current.filter === "all" ||
              item.post.type === current.filter,
          ).length;

          const lastPage = Math.max(
            1,
            Math.ceil(count / pageSize),
          );

          return {
            ...current,
            page: Math.min(
              current.page,
              lastPage,
            ),
          };
        });
      } else if (
        response.code !== "UNAUTHORIZED"
      ) {
        if (
          response.code === "INTERNAL_ERROR" ||
          response.code === "NETWORK_ERROR"
        ) {
          response = {
            ...response,
            message:
              "Không thể tải danh sách bài viết đã lưu. Vui lòng thử lại.",
          };
        }

        toast({
          type: "error",
          message: response.message,
        });
      }

      setLoaded({
        service,
        revision,
        attempt,
        response,
      });
    }

    void load();

    return () => controller.abort();
  }, [
    service,
    revision,
    attempt,
    pageSize,
    toast,
  ]);

  const result =
    loaded?.service === service &&
    loaded.revision === revision &&
    loaded.attempt === attempt
      ? loaded.response
      : null;

  if (!result) {
    return (
      <div className="flex min-h-48 items-center justify-center">
        <LoadingSpinner
          label="Đang tải bài viết đã lưu..."
        />
      </div>
    );
  }

  if (!result.success) {
    if (result.code === "UNAUTHORIZED") {
      return <LoginRequiredState />;
    }

    return (
      <ErrorMessage
        message={result.message}
        onRetry={() =>
          setAttempt((value) => value + 1)
        }
      />
    );
  }

  const items = result.data.items;

  const counts = {
    all: items.length,

    lost: items.filter(
      (item) => item.post.type === "lost",
    ).length,

    found: items.filter(
      (item) => item.post.type === "found",
    ).length,

    adoption: items.filter(
      (item) => item.post.type === "adoption",
    ).length,
  };

  const filteredItems = items.filter(
    (item) =>
      selection.filter === "all" ||
      item.post.type === selection.filter,
  );

  const totalPages = Math.max(
    1,
    Math.ceil(
      filteredItems.length / pageSize,
    ),
  );

  const currentPage = Math.min(
    selection.page,
    totalPages,
  );

  const visibleItems = filteredItems.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  return (
    <div className="space-y-6">
      {/* Bộ lọc theo layout gốc */}
      <div
        className="flex flex-wrap items-center gap-2.5"
        aria-label="Lọc bài viết đã lưu"
      >
        {FILTERS.map(({ value, label }) => {
          const active =
            selection.filter === value;

          return (
            <button
              key={value}
              type="button"
              aria-pressed={active}
              onClick={() =>
                setSelection({
                  filter: value,
                  page: 1,
                })
              }
              className={`
                inline-flex min-h-10 items-center
                gap-2 rounded-full border
                px-4 py-2
                font-sans text-sm font-medium
                transition-colors
                ${
                  active
                    ? "border-text bg-text text-white"
                    : "border-border bg-white text-text hover:bg-primary-soft"
                }
              `}
            >
              {label}

              <span
                className={`
                  inline-flex min-w-5
                  items-center justify-center
                  rounded-full px-1.5 py-0.5
                  text-xs
                  ${
                    active
                      ? "bg-primary text-white"
                      : "text-text-muted"
                  }
                `}
              >
                {counts[value]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Danh sách rỗng */}

      {items.length === 0 ? (
        <EmptyState
          title="Chưa có bài viết đã lưu"
          description="Lưu những bài viết bạn quan tâm để dễ dàng xem lại."
          action={
            <Link
              href="/"
              className="inline-flex rounded-button bg-primary px-5 py-2.5 font-bold text-white hover:bg-primary-dark"
            >
              Khám phá bài đăng
            </Link>
          }
        />
      ) : visibleItems.length === 0 ? (
        <EmptyState
          title="Không có bài viết phù hợp"
          description="Bạn chưa lưu bài viết thuộc nhóm này."
          action={
            <Button
              variant="outline"
              onClick={() =>
                setSelection({
                  filter: "all",
                  page: 1,
                })
              }
            >
              Xem tất cả
            </Button>
          }
        />
      ) : (
        <>
          {/* Grid theo chiều rộng vùng nội dung */}
          <div
            className="
              grid grid-cols-1 gap-5
              @min-[34rem]:grid-cols-2
              @min-[53rem]:grid-cols-3
            "
          >
            {visibleItems.map((item) => (
              <PostCard
                key={item._id}
                post={item.post}
              />
            ))}
          </div>

          {totalPages > 1 && (
            <Pagination
              page={currentPage}
              totalPages={totalPages}
              onPageChange={(page) =>
                setSelection((current) => ({
                  ...current,
                  page,
                }))
              }
            />
          )}
        </>
      )}
    </div>
  );
}

// Component chính của trang /saved.

export default function SavedPostsView({
  pageSize = PAGE_SIZE,
  embedded = false,
}: {
  pageSize?: number;
  embedded?: boolean;
}) {
  const savedPosts = useSavedPosts();

  return (
    <section
      className={`
        @container min-h-[50vh]
        w-full min-w-0 space-y-6
        ${
          embedded
            ? ""
            : "mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-20 lg:py-12"
        }
      `}
    >
      <div className="space-y-2">
        <h1 className="font-heading text-3xl font-extrabold text-text">
          Bài viết đã lưu
        </h1>

        <p className="font-sans text-sm text-text-muted">
          Những bài bạn đang theo dõi.
          Bấm biểu tượng lưu lần nữa để bỏ lưu.
        </p>
      </div>

      {!savedPosts ? (
        <EmptyState
          title="Chức năng lưu bài chưa được kết nối"
          description="Danh sách bài viết đã lưu sẽ khả dụng sau khi tích hợp xác thực."
        />
      ) : savedPosts.isAuthLoading ? (
        <div className="flex min-h-48 items-center justify-center">
          <LoadingSpinner
            label="Đang kiểm tra đăng nhập..."
          />
        </div>
      ) : !savedPosts.viewerId ? (
        <LoginRequiredState />
      ) : (
        <SavedPostsList
          key={`${savedPosts.viewerId}:${pageSize}`}
          pageSize={pageSize}
          service={savedPosts.service}
          revision={savedPosts.revision}
        />
      )}
    </section>
  );
}