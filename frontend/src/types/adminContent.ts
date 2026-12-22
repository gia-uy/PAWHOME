/**
 * PawHome - Admin Content Types
 * Contract v1.4, TV1-12 (Uy).
 */

import type {
  ApiResponse,
  Paged,
  PostDto,
  PostType,
  PostListStatus,
  DeletePostResult,
} from "@/types/post";

import type {
  CommentDto,
  DeleteCommentResult,
} from "@/types/comment";

// Trạng thái hiển thị bài đăng
export type AdminPostVisibility =
  | "all"
  | "visible"
  | "hidden";

// DTO bài đăng dành cho Admin
export interface AdminPostDto extends PostDto {
  isHidden: boolean;
  deletedAt: string | null;
}

// GET /api/admin/posts
export interface AdminPostListQuery {
  keyword?: string;
  type?: PostType;
  status?: PostListStatus;
  visibility?: AdminPostVisibility;
  page?: number;
  limit?: number;
}

// PATCH /api/admin/posts/:id/visibility
export interface AdminPostVisibilityPayload {
  isHidden: boolean;
}

// GET /api/admin/comments
export interface AdminCommentListQuery {
  keyword?: string;
  postId?: string;
  authorId?: string;
  page?: number;
  limit?: number;
}

// Interface dùng chung cho API thật và Mock
export interface AdminContentService {
  listPosts(
    query?: AdminPostListQuery,
    signal?: AbortSignal
  ): Promise<ApiResponse<Paged<AdminPostDto>>>;

  updatePostVisibility(
    postId: string,
    payload: AdminPostVisibilityPayload
  ): Promise<ApiResponse<AdminPostDto>>;

  deletePost(
    postId: string
  ): Promise<ApiResponse<DeletePostResult>>;

  listComments(
    query?: AdminCommentListQuery,
    signal?: AbortSignal
  ): Promise<ApiResponse<Paged<CommentDto>>>;

  deleteComment(
    commentId: string
  ): Promise<ApiResponse<DeleteCommentResult>>;
}