
/**
 * PawHome - Comment Types
 * Contract v1.4, TV1-08 (Uy).
 */

import type {
  ApiResponse,
  Paged,
  PostAuthor,
} from "./post";

// Same public user shape as PostAuthor (UserMini).
export type CommentUser = PostAuthor;

// Public DTO for existing root comments and replies.
export interface CommentDto {
  _id: string;
  postId: string;
  authorId: string;
  author: CommentUser;

  content: string;
  parentId: string | null;
  replyToUserId: string | null;
  replyToUser: CommentUser | null;

  replyCount: number;
  isEdited: boolean;
  createdAt: string;
  updatedAt: string;
}

// GET root comments / replies.
export interface CommentListQuery {
  page?: number;
  limit?: number;
}

export type CommentListResult = Paged<CommentDto>;

// POST root comment.
export interface CreateRootCommentPayload {
  content: string;
  parentId?: null;
  replyToUserId?: null;
}

// POST reply, always pointing to the root comment.
export interface CreateReplyCommentPayload {
  content: string;
  parentId: string;
  replyToUserId: string;
}

export type CreateCommentPayload =
  | CreateRootCommentPayload
  | CreateReplyCommentPayload;

// PATCH /api/comments/:id.
export interface UpdateCommentPayload {
  content: string;
}

// DELETE /api/comments/:id.
export interface DeleteCommentResult {
  commentId: string;
  deleted: true;
  deletedCount: number;
}

// Shared interface for mock and real frontend adapters.
export interface CommentService {
  listRootComments(
    postId: string,
    query?: CommentListQuery,
  ): Promise<ApiResponse<CommentListResult>>;

  listReplies(
    commentId: string,
    query?: CommentListQuery,
  ): Promise<ApiResponse<CommentListResult>>;

  createComment(
    postId: string,
    input: CreateCommentPayload,
  ): Promise<ApiResponse<CommentDto>>;

  updateComment(
    commentId: string,
    input: UpdateCommentPayload,
  ): Promise<ApiResponse<CommentDto>>;

  deleteComment(
    commentId: string,
  ): Promise<ApiResponse<DeleteCommentResult>>;
}
