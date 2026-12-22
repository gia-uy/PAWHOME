"use client";

/**
 * PawHome - Saved posts page
 * Contract v1.4, TV1-09 (Uy).
 */

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bookmark } from "lucide-react";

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

import type { ApiResponse } from "@/types/post";

import type {
  SavedPostListResult,
  SavedPostService,
} from "@/types/savedPost";

interface LoadResult {
  service: SavedPostService;
  page: number;
  revision: number;
  attempt: number;
  response: ApiResponse<SavedPostListResult>;
}

const PAGE_SIZE = 12;

// Guest hoặc phiên đăng nhập đã hết hạn

function LoginRequiredState() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <EmptyState
        title="Bạn cần đăng nhập"
        description="Đăng nhập để xem danh sách bài đăng đã lưu của bạn."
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

// Danh sách bài đăng đã lưu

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
  const [page, setPage] = useState(1);

  const [attempt, setAttempt] = useState(0);

  const [loaded, setLoaded] =
    useState<LoadResult | null>(null);

  // Tải danh sách bài đăng đã lưu

  useEffect(() => {
    const controller = new AbortController();

    async function loadSavedPosts() {
      let response: ApiResponse<SavedPostListResult>;

      try {
        response = await service.listSavedPosts(
          {
            page,
            limit: pageSize,
          },
          controller.signal,
        );
      } catch {
        if (controller.signal.aborted) return;

        response = {
          success: false,
          data: null,
          code: "INTERNAL_ERROR",
          message:
            "Không thể tải bài đăng đã lưu. Vui lòng thử lại.",
        };
      }

      if (controller.signal.aborted) return;

      // Sau khi bỏ lưu, trang cuối có thể không còn tồn tại

      if (response.success) {
  const lastPage = Math.max(
    1,
    response.data.totalPages,
  );

  if (page > lastPage) {
    setPage(lastPage);
    return;
  }
} else if (response.code !== "UNAUTHORIZED") {
  if (
    response.code === "INTERNAL_ERROR" ||
    response.code === "NETWORK_ERROR"
  ) {
    response = {
      ...response,
      message:
        "Không thể tải danh sách bài đăng đã lưu. Vui lòng thử lại.",
    };
  }

  toast({
    type: "error",
    message: response.message,
  });
}

      setLoaded({
        service,
        page,
        revision,
        attempt,
        response,
      });
    }

    void loadSavedPosts();

    return () => controller.abort();

  }, [service, page, revision, attempt, pageSize, toast]);

  // Chỉ hiển thị kết quả của request hiện tại

  const result =
    loaded?.service === service &&
    loaded.page === page &&
    loaded.revision === revision &&
    loaded.attempt === attempt
      ? loaded.response
      : null;

  // Trạng thái đang tải

  if (!result) {
    return (
      <div className="flex min-h-48 items-center justify-center">
        <LoadingSpinner
          label="Đang tải bài đăng đã lưu..."
        />
      </div>
    );
  }

  // Trạng thái lỗi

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

  const {
    items,
    total,
    totalPages,
  } = result.data;

  // Trạng thái danh sách rỗng

  if (items.length === 0) {
    return (
      <EmptyState
        title="Chưa có bài đăng đã lưu"
        description="Lưu những bài đăng bạn quan tâm để dễ dàng xem lại."
        action={
          <Link
            href="/"
            className="
              inline-flex rounded-button
              bg-primary px-5 py-2.5
              font-sans text-sm font-bold
              text-white hover:bg-primary-dark
            "
          >
            Khám phá bài đăng
          </Link>
        }
      />
    );
  }

  // Hiển thị danh sách và phân trang

  return (
    <div className="space-y-6">
      <p className="font-sans text-sm text-text-muted">
        {total} bài đăng đã lưu
      </p>

      <div
        className="
          grid grid-cols-1 gap-5
          sm:grid-cols-2
          lg:grid-cols-3
          xl:grid-cols-4
        "
      >
        {items.map((item) => (
          <PostCard
            key={item._id}
            post={item.post}
          />
        ))}
      </div>

      <Pagination
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
      />
    </div>
  );
}

// Component chính của trang /saved

export default function SavedPostsView({
  pageSize = PAGE_SIZE,
}: {
  pageSize?: number;
}) {
  const savedPosts = useSavedPosts();

  return (
    <section
      className="
        mx-auto min-h-[50vh]
        w-full max-w-[1440px]
        space-y-6 px-4 py-8
        sm:px-6 lg:px-20 lg:py-12
      "
    >
      <h1
        className="
          flex items-center gap-3
          font-heading text-3xl
          font-extrabold text-text
        "
      >
        <Bookmark
          size={28}
          className="shrink-0 text-primary"
          aria-hidden="true"
        />

        Bài đăng đã lưu
      </h1>

      {!savedPosts ? (
        <EmptyState
          title="Chức năng lưu bài chưa được kết nối"
          description="Danh sách bài đăng đã lưu sẽ khả dụng sau khi tích hợp xác thực."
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