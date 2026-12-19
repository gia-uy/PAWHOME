
"use client";

import { Avatar } from "@/components/ui";

import type { CommentDto } from "@/types/comment";

interface CommentItemProps {
  comment: CommentDto;
  viewerId?: string | null;

  canReply?: boolean;
  disabled?: boolean;

  onReply?: (comment: CommentDto) => void;
  onEdit?: (comment: CommentDto) => void;
  onDelete?: (comment: CommentDto) => void;
}

function formatCommentTime(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

const actionClass = `
  rounded-md px-2 py-1
  font-sans text-xs font-semibold text-text-muted
  transition-colors hover:bg-primary-soft hover:text-primary-dark
  focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary
  disabled:cursor-not-allowed disabled:opacity-50
`;

export function CommentItem({
  comment,
  viewerId,
  canReply = true,
  disabled = false,
  onReply,
  onEdit,
  onDelete,
}: CommentItemProps) {
  const isOwner =
    viewerId != null &&
    viewerId === comment.authorId;

  return (
    <div className="flex items-start gap-3">
      <Avatar
        name={comment.author.name}
        src={comment.author.avatarUrl}
        size="md"
      />

      <div className="min-w-0 flex-1">
        <div className="space-y-2 rounded-xl bg-background px-4 py-3">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="break-words font-sans text-sm font-bold text-text">
              {comment.author.name}
            </span>

            <time
              dateTime={comment.createdAt}
              className="font-sans text-xs text-text-muted"
            >
              {formatCommentTime(comment.createdAt)}
            </time>

            {comment.isEdited && (
              <span className="font-sans text-xs italic text-text-muted">
                Đã chỉnh sửa
              </span>
            )}
          </div>

          <p className="whitespace-pre-wrap break-words font-sans text-sm leading-relaxed text-text">
            {comment.replyToUser && (
              <span className="mr-1 font-semibold text-primary-dark">
                @{comment.replyToUser.name}
              </span>
            )}

            {comment.content}
          </p>
        </div>

        <div className="mt-1 flex flex-wrap items-center gap-1">
          {canReply && onReply && (
            <button
              type="button"
              disabled={disabled}
              className={actionClass}
              onClick={() => onReply(comment)}
            >
              Trả lời
            </button>
          )}

          {isOwner && onEdit && (
            <button
              type="button"
              disabled={disabled}
              className={actionClass}
              onClick={() => onEdit(comment)}
            >
              Sửa
            </button>
          )}

          {isOwner && onDelete && (
            <button
              type="button"
              disabled={disabled}
              className={`${actionClass} hover:text-danger`}
              onClick={() => onDelete(comment)}
            >
              Xóa
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
