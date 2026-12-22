
"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { MessageCircle } from "lucide-react";

import {
  Button,
  EmptyState,
  ErrorMessage,
  LoadingSpinner,
  LoginRequiredModal,
  Pagination,
  useToast,
} from "@/components/ui";

import type {
  CommentDto,
  CommentListResult,
  CommentService,
} from "@/types/comment";

import type { ApiResponse } from "@/types/post";

import { CommentComposer } from "./CommentComposer";
import { CommentThread } from "./CommentThread";

const PAGE_SIZE = 12;

interface CommentSectionProps {
  postId: string;
  initialCommentCount: number;

  service: CommentService;

  viewerId: string | null;
  isAuthLoading?: boolean;
}

export function CommentSection({
  postId,
  initialCommentCount,
  service,
  viewerId,
  isAuthLoading = false,
}: CommentSectionProps) {
  const { toast } = useToast();

  const [comments, setComments] =
    useState<CommentListResult | null>(null);

  const [commentCount, setCommentCount] =
    useState(initialCommentCount);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [loginRequired, setLoginRequired] =
    useState(false);

  const requestId = useRef(0);
  const requestedPage = useRef(1);
  const fetchRoots = useCallback(
  async (page: number, signal?: AbortSignal) => {
    if (signal?.aborted) return;

    const currentRequest = ++requestId.current;

    requestedPage.current = page;

    const isCurrent = () =>
      !signal?.aborted &&
      currentRequest === requestId.current;

    try {
      let result = await service.listRootComments(
        postId,
        {
          page,
          limit: PAGE_SIZE,
        },
      );

      if (!isCurrent()) return;

      if (
        result.success &&
        page > 1 &&
        page > result.data.totalPages
      ) {
        const safePage = Math.max(
          1,
          result.data.totalPages,
        );

        requestedPage.current = safePage;

        result = await service.listRootComments(
          postId,
          {
            page: safePage,
            limit: PAGE_SIZE,
          },
        );
      }

      if (!isCurrent()) return;

      if (!result.success) {
        setError(result.message);
        return;
      }

      setError("");
      setComments(result.data);
    } catch {
      if (isCurrent()) {
        setError("Không thể tải danh sách bình luận.");
      }
    } finally {
      if (isCurrent()) {
        setLoading(false);
      }
    }
  },
  [postId, service],
);

useEffect(() => {
  const controller = new AbortController();

  queueMicrotask(() => {
    if (!controller.signal.aborted) {
      void fetchRoots(1, controller.signal);
    }
  });

  return () => {
    controller.abort();
  };
}, [fetchRoots]);


  async function reloadRoots(page: number) {
    setLoading(true);
    setError("");

    await fetchRoots(page);
  }

  function openLoginRequired() {
    if (!isAuthLoading) {
      setLoginRequired(true);
    }
  }

  async function submitRootComment(
    content: string,
  ): Promise<ApiResponse<CommentDto>> {
    if (!viewerId) {
      openLoginRequired();

      return {
        success: false,
        data: null,
        code: "UNAUTHORIZED",
        message: "Vui lòng đăng nhập.",
      };
    }

    let result: ApiResponse<CommentDto>;

    try {
      result = await service.createComment(
        postId,
        { content },
      );
    } catch {
      return {
        success: false,
        data: null,
        code: "INTERNAL_ERROR",
        message: "Không thể gửi bình luận.",
      };
    }

    if (!result.success) {
      if (
        [
          "UNAUTHORIZED",
          "TOKEN_EXPIRED",
          "INVALID_TOKEN",
        ].includes(result.code)
      ) {
        openLoginRequired();
      }

      return result;
    }

    setCommentCount(
      (current) => current + 1,
    );

    toast({
      message: "Đã gửi bình luận.",
      type: "success",
    });

    await reloadRoots(1);

    return result;
  }

  async function handleThreadMutation(
    countDelta: number,
    deletedRootId?: string,
  ) {
    setCommentCount(
      (current) => Math.max(0, current + countDelta),
    );

    if (deletedRootId) {
      setComments((current) =>
        current
          ? {
              ...current,
              items: current.items.filter(
                (root) => root._id !== deletedRootId,
              ),
            }
          : null,
      );
    }

    await reloadRoots(comments?.page ?? 1);
  }

  return (
    <section
      id="comments"
      className="space-y-6 rounded-card border border-border bg-card p-5 sm:p-6"
      aria-label="Bình luận bài đăng"
    >
      {/* Heading */}
      <div className="flex items-center gap-3">
        <MessageCircle
          size={24}
          className="text-primary"
          aria-hidden="true"
        />

        <h2 className="font-heading text-xl font-bold text-text">
          Bình luận{" "}
          <span
            aria-live="polite"
            className="text-primary-dark"
          >
            ({commentCount})
          </span>
        </h2>
      </div>

      {/* Authentication-dependent composer */}
      {isAuthLoading ? (
        <LoadingSpinner label="Đang tải thông tin tài khoản..." />
      ) : viewerId ? (
        <CommentComposer
          key={`composer-${postId}-${viewerId}`}
          disabled={loading}
          onSubmit={submitRootComment}
        />
      ) : (
        <Button
          variant="outline"
          onClick={openLoginRequired}
          className="w-full justify-start sm:w-auto"
        >
          <MessageCircle size={18} aria-hidden="true" />
          Đăng nhập để bình luận
        </Button>
      )}

      {/* Loading and error states */}
      {loading && (
        <div className="py-2">
          <LoadingSpinner label="Đang tải bình luận..." />
        </div>
      )}

      {error ? (
        <ErrorMessage
          message={error}
          onRetry={() => {
            void reloadRoots(requestedPage.current);
          }}
        />
      ) : comments?.items.length ? (
        <>
          <div className="space-y-5">
            {comments.items.map((root) => (
              <CommentThread
                key={root._id}
                root={root}
                service={service}
                viewerId={viewerId}
                disabled={loading || isAuthLoading}
                onLoginRequired={openLoginRequired}
                onMutated={handleThreadMutation}
              />
            ))}
          </div>

          {!loading && (
            <Pagination
              page={comments.page}
              totalPages={comments.totalPages}
              onPageChange={(page) => {
                void reloadRoots(page);
              }}
            />
          )}
        </>
      ) : !loading && (
        <EmptyState
          title="Chưa có bình luận"
          description="Hãy chia sẻ thông tin hữu ích để hỗ trợ cộng đồng PawHome."
        />
      )}

      <LoginRequiredModal
        isOpen={loginRequired}
        onClose={() => setLoginRequired(false)}
        returnTo={`/posts/${postId}`}
      />
    </section>
  );
}
