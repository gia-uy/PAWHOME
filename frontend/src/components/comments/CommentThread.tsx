
"use client";

import { useRef, useState } from "react";

import {
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorMessage,
  LoadingSpinner,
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
import { CommentItem } from "./CommentItem";

const PAGE_SIZE = 12;

interface CommentThreadProps {
  root: CommentDto;
  service: CommentService;
  viewerId: string | null;
  disabled?: boolean;

  onLoginRequired: () => void;

  onMutated: (
    countDelta: number,
    deletedRootId?: string,
  ) => Promise<void>;
}

export function CommentThread({
  root,
  service,
  viewerId,
  disabled = false,
  onLoginRequired,
  onMutated,
}: CommentThreadProps) {
  const { toast } = useToast();

  const [expanded, setExpanded] = useState(false);

  const [replies, setReplies] =
    useState<CommentListResult | null>(null);

  const [replyLoading, setReplyLoading] = useState(false);
  const [replyError, setReplyError] = useState("");

  const [replyTarget, setReplyTarget] =
    useState<CommentDto | null>(null);

  const [editTarget, setEditTarget] =
    useState<CommentDto | null>(null);

  const [deleteTarget, setDeleteTarget] =
    useState<CommentDto | null>(null);

  const [busy, setBusy] = useState(false);

  const mutationPending = useRef(false);
  const replyRequestId = useRef(0);

  async function loadReplies(page = 1) {
    const requestId = ++replyRequestId.current;

    setReplyLoading(true);
    setReplyError("");

    try {
      let result = await service.listReplies(
        root._id,
        {
          page,
          limit: PAGE_SIZE,
        },
      );

      if (requestId !== replyRequestId.current) return;

      // After deletion, the current page may no longer exist.
      if (
        result.success &&
        page > 1 &&
        page > result.data.totalPages
      ) {
        result = await service.listReplies(
          root._id,
          {
            page: Math.max(1, result.data.totalPages),
            limit: PAGE_SIZE,
          },
        );
      }

      if (requestId !== replyRequestId.current) return;

      if (!result.success) {
        setReplyError(result.message);
        return;
      }

      setReplies(result.data);
    } catch {
      if (requestId === replyRequestId.current) {
        setReplyError("Không thể tải câu trả lời.");
      }
    } finally {
      if (requestId === replyRequestId.current) {
        setReplyLoading(false);
      }
    }
  }

  function toggleReplies() {
    if (expanded) {
      setExpanded(false);
      return;
    }

    setExpanded(true);

    void loadReplies(replies?.page ?? 1);
  }

  function startReply(comment: CommentDto) {
    if (disabled || busy) return;

    if (!viewerId) {
      onLoginRequired();
      return;
    }

    setEditTarget(null);
    setReplyTarget(comment);
  }

  function startEdit(comment: CommentDto) {
    if (
      disabled ||
      busy ||
      viewerId !== comment.authorId
    ) {
      return;
    }

    setReplyTarget(null);
    setEditTarget(comment);
  }

  function startDelete(comment: CommentDto) {
    if (
      disabled ||
      busy ||
      viewerId !== comment.authorId
    ) {
      return;
    }

    setDeleteTarget(comment);
  }

  async function runMutation<T>(
    work: () => Promise<ApiResponse<T>>,
    afterSuccess: (data: T) => Promise<void>,
  ): Promise<ApiResponse<T>> {
    if (!viewerId) {
      onLoginRequired();

      return {
        success: false,
        data: null,
        code: "UNAUTHORIZED",
        message: "Vui lòng đăng nhập.",
      };
    }

    if (disabled || mutationPending.current) {
      return {
        success: false,
        data: null,
        code: "CONFLICT",
        message: "Vui lòng chờ thao tác hiện tại hoàn thành.",
      };
    }

    mutationPending.current = true;
    setBusy(true);

    try {
      let result: ApiResponse<T>;

      try {
        result = await work();
      } catch {
        result = {
          success: false,
          data: null,
          code: "INTERNAL_ERROR",
          message: "Không thể thực hiện thao tác.",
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
          onLoginRequired();
        }

        return result;
      }

      // A refresh error must not turn a successful write
      // into a failed mutation and cause duplicate submission.
      try {
        await afterSuccess(result.data);
      } catch {
        toast({
          message: "Đã lưu thay đổi. Vui lòng tải lại danh sách.",
          type: "info",
        });
      }

      return result;
    } finally {
      mutationPending.current = false;
      setBusy(false);
    }
  }

  async function submitReply(content: string) {
    const target = replyTarget;

    if (!target) {
      return {
        success: false,
        data: null,
        code: "VALIDATION_ERROR",
        message: "Bình luận gốc không còn khả dụng.",
      } as const;
    }

    return runMutation(
      () =>
        service.createComment(root.postId, {
          content,
          parentId: root._id,
          replyToUserId: target.authorId,
        }),

      async () => {
        setReplyTarget(null);
        setExpanded(true);

        toast({
          message: "Đã gửi câu trả lời.",
          type: "success",
        });

        const lastPage = Math.max(
          1,
          Math.ceil((root.replyCount + 1) / PAGE_SIZE),
        );

        await Promise.all([
          loadReplies(lastPage),
          onMutated(1),
        ]);
      },
    );
  }

  async function submitEdit(content: string) {
    const target = editTarget;

    if (!target) {
      return {
        success: false,
        data: null,
        code: "NOT_FOUND",
        message: "Không tìm thấy bình luận.",
      } as const;
    }

    return runMutation(
      () =>
        service.updateComment(target._id, {
          content,
        }),

      async () => {
        setEditTarget(null);

        toast({
          message: "Đã cập nhật bình luận.",
          type: "success",
        });

        if (target.parentId !== null) {
          await loadReplies(replies?.page ?? 1);
        } else {
          await onMutated(0);
        }
      },
    );
  }

  async function confirmDelete() {
    const target = deleteTarget;

    if (!target) return;

    const result = await runMutation(
      () => service.deleteComment(target._id),

      async ({ deletedCount }) => {
        setDeleteTarget(null);
        setEditTarget(null);
        setReplyTarget(null);

        toast({
          message: "Đã xóa bình luận.",
          type: "success",
        });

        if (target.parentId !== null) {
          setReplies((current) =>
            current
              ? {
                  ...current,
                  items: current.items.filter(
                    (reply) => reply._id !== target._id,
                  ),
                }
              : null,
          );

          await Promise.all([
            loadReplies(replies?.page ?? 1),
            onMutated(-deletedCount),
          ]);
        } else {
          await onMutated(-deletedCount, target._id);
        }
      },
    );

    if (!result.success) {
  toast({
    message:
      ["INTERNAL_ERROR", "NETWORK_ERROR"].includes(result.code)
        ? "Không thể xóa bình luận. Vui lòng thử lại."
        : result.message,
    type: "error",
  });
}
  }

  function renderComment(comment: CommentDto) {
    return (
      <div className="space-y-3">
        <CommentItem
          comment={comment}
          viewerId={viewerId}
          disabled={disabled || busy}
          onReply={startReply}
          onEdit={startEdit}
          onDelete={startDelete}
        />

        {editTarget?._id === comment._id &&
          viewerId === comment.authorId && (
            <div className="ml-6 sm:ml-12">
              <CommentComposer
                key={`edit-${comment._id}`}
                label="Chỉnh sửa bình luận"
                initialContent={editTarget.content}
                submitLabel="Lưu thay đổi"
                disabled={disabled || busy}
                onSubmit={submitEdit}
                onCancel={() => setEditTarget(null)}
              />
            </div>
          )}
      </div>
    );
  }

  return (
    <article className="space-y-4 border-b border-border pb-5 last:border-b-0">

      {renderComment(root)}

      {(root.replyCount > 0 || expanded) && (
        <div className="ml-6 sm:ml-12">
          <Button
            variant="ghost"
            onClick={toggleReplies}
            aria-expanded={expanded}
          >
            {expanded
              ? "Thu gọn câu trả lời"
              : `Xem ${root.replyCount} câu trả lời`}
          </Button>
        </div>
      )}

      {expanded && (
        <div className="ml-4 space-y-4 border-l-2 border-border pl-3 sm:ml-12 sm:pl-4">

          {replyLoading ? (
            <LoadingSpinner label="Đang tải câu trả lời..." />
          ) : replyError ? (
            <ErrorMessage
              message={replyError}
              onRetry={() => {
                void loadReplies(replies?.page ?? 1);
              }}
            />
          ) : replies?.items.length ? (
            <>
              {replies.items.map((reply) => (
                <div key={reply._id}>
                  {renderComment(reply)}
                </div>
              ))}

              <Pagination
                page={replies.page}
                totalPages={replies.totalPages}
                onPageChange={(page) => {
                  void loadReplies(page);
                }}
              />
            </>
          ) : (
            <EmptyState
              title="Chưa có câu trả lời"
            />
          )}

        </div>
      )}

      {replyTarget && viewerId && (
        <div className="ml-4 border-l-2 border-primary pl-3 sm:ml-12 sm:pl-4">
          <CommentComposer
            key={`reply-${replyTarget._id}`}
            label={`Trả lời ${replyTarget.author.name}`}
            placeholder="Nhập câu trả lời..."
            submitLabel="Gửi trả lời"
            disabled={disabled || busy}
            onSubmit={submitReply}
            onCancel={() => setReplyTarget(null)}
          />
        </div>
      )}

      <ConfirmDialog
        isOpen={deleteTarget !== null}
        onClose={() => {
          if (!busy) setDeleteTarget(null);
        }}
        title="Xóa bình luận"
        message={
          deleteTarget?.parentId === null
            ? "Bình luận này và tất cả câu trả lời sẽ bị xóa vĩnh viễn. Bạn có chắc chắn muốn xóa không?"
            : "Câu trả lời này sẽ bị xóa vĩnh viễn. Bạn có chắc chắn muốn xóa không?"
        }
        confirmLabel="Xóa bình luận"
        isLoading={busy}
        onConfirm={confirmDelete}
      />

    </article>
  );
}
