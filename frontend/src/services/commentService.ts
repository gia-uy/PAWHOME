
/**
 * PawHome - Comment API Service
 * Contract v1.4, TV1-08 (Uy).
 * Uses the shared Axios client supplied by TV2.
 */

import {
  isAxiosError,
  type AxiosInstance,
  type AxiosResponse,
} from "axios";

import { apiClient } from "@/lib/apiClient";

import type {
  ApiFailure,
  ApiResponse,
} from "@/types/post";

import type {
  CommentDto,
  CommentListQuery,
  CommentListResult,
  CommentService,
  CreateCommentPayload,
  UpdateCommentPayload,
  DeleteCommentResult,
} from "@/types/comment";

interface CommentServicePaths {
  postsPath: string;
  commentsPath: string;
}

const OBJECT_ID = /^[0-9a-fA-F]{24}$/;

function failure(
  code: string,
  message: string,
): ApiFailure {
  return {
    success: false,
    data: null,
    code,
    message,
  };
}

export function createCommentService(
  client: AxiosInstance,
  paths: CommentServicePaths,
): CommentService {
  const postsPath = paths.postsPath.replace(/\/+$/, "");
  const commentsPath = paths.commentsPath.replace(/\/+$/, "");

  if (!postsPath || !commentsPath) {
    throw new Error("Comment API paths are required.");
  }

  async function execute<T>(
    request: () => Promise<AxiosResponse<ApiResponse<T>>>,
  ): Promise<ApiResponse<T>> {
    try {
      const response = await request();
      const data = response.data;

      if (
        data?.success === true &&
        typeof data.message === "string" &&
        Object.hasOwn(data, "data")
      ) {
        return data;
      }

      if (
        data?.success === false &&
        data.data === null &&
        typeof data.message === "string" &&
        typeof data.code === "string"
      ) {
        return data;
      }

      return failure(
        "INTERNAL_ERROR",
        "Phản hồi từ máy chủ không hợp lệ.",
      );
    } catch (error) {
      if (isAxiosError<ApiFailure>(error)) {
        const data = error.response?.data;

        if (
          data?.success === false &&
          data.data === null &&
          typeof data.message === "string" &&
          typeof data.code === "string"
        ) {
          return data;
        }

        if (!error.response) {
          return failure(
            "NETWORK_ERROR",
            "Không thể kết nối máy chủ. Vui lòng thử lại.",
          );
        }
      }

      return failure(
        "INTERNAL_ERROR",
        "Không thể thực hiện thao tác bình luận.",
      );
    }
  }

  async function withId<T>(
    id: string,
    field: string,
    request: (
      encodedId: string,
    ) => Promise<AxiosResponse<ApiResponse<T>>>,
  ): Promise<ApiResponse<T>> {
    if (typeof id !== "string" || !OBJECT_ID.test(id)) {
      return {
        success: false,
        data: null,
        code: "VALIDATION_ERROR",
        message: "ID không hợp lệ.",
        errors: [
          {
            field,
            message: "ID không hợp lệ.",
          },
        ],
      };
    }

    return execute(
      () => request(encodeURIComponent(id.toLowerCase())),
    );
  }

  // GET /api/posts/:id/comments
  async function listRootComments(
    postId: string,
    query: CommentListQuery = {},
  ): Promise<ApiResponse<CommentListResult>> {
    return withId(
      postId,
      "postId",
      (id) =>
        client.get<ApiResponse<CommentListResult>>(
          `${postsPath}/${id}/comments`,
          {
            params: query,
          },
        ),
    );
  }

  // GET /api/comments/:id/replies
  async function listReplies(
    commentId: string,
    query: CommentListQuery = {},
  ): Promise<ApiResponse<CommentListResult>> {
    return withId(
      commentId,
      "commentId",
      (id) =>
        client.get<ApiResponse<CommentListResult>>(
          `${commentsPath}/${id}/replies`,
          {
            params: query,
          },
        ),
    );
  }

  // POST /api/posts/:id/comments
  async function createComment(
    postId: string,
    input: CreateCommentPayload,
  ): Promise<ApiResponse<CommentDto>> {
    return withId(
      postId,
      "postId",
      (id) =>
        client.post<ApiResponse<CommentDto>>(
          `${postsPath}/${id}/comments`,
          input,
        ),
    );
  }

  // PATCH /api/comments/:id
  async function updateComment(
    commentId: string,
    input: UpdateCommentPayload,
  ): Promise<ApiResponse<CommentDto>> {
    return withId(
      commentId,
      "commentId",
      (id) =>
        client.patch<ApiResponse<CommentDto>>(
          `${commentsPath}/${id}`,
          input,
        ),
    );
  }

  // DELETE /api/comments/:id
  async function deleteComment(
    commentId: string,
  ): Promise<ApiResponse<DeleteCommentResult>> {
    return withId(
      commentId,
      "commentId",
      (id) =>
        client.delete<ApiResponse<DeleteCommentResult>>(
          `${commentsPath}/${id}`,
        ),
    );
  }

  return {
    listRootComments,
    listReplies,
    createComment,
    updateComment,
    deleteComment,
  };
}

export const commentService = createCommentService(
  apiClient,
  {
    postsPath: "/posts",
    commentsPath: "/comments",
  }
);