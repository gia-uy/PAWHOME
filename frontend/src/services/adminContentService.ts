/**
 * PawHome - Admin Content API Service
 * Contract v1.4, TV1-12 (Uy).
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
  Paged,
  DeletePostResult,
} from "@/types/post";

import type {
  CommentDto,
  DeleteCommentResult,
} from "@/types/comment";

import type {
  AdminContentService,
  AdminPostDto,
  AdminPostListQuery,
  AdminPostVisibilityPayload,
  AdminCommentListQuery,
} from "@/types/adminContent";

const OBJECT_ID = /^[0-9a-fA-F]{24}$/;

function failure(
  code: string,
  message: string
): ApiFailure {
  return {
    success: false,
    data: null,
    code,
    message,
    errors: [],
  };
}

function isApiFailure(
  data: unknown
): data is ApiFailure {
  if (!data || typeof data !== "object") {
    return false;
  }

  const value = data as Partial<ApiFailure>;

  return (
    value.success === false &&
    value.data === null &&
    typeof value.code === "string" &&
    typeof value.message === "string"
  );
}

export function createAdminContentService(
  client: AxiosInstance
): AdminContentService {
  const postsPath = "/admin/posts";
  const commentsPath = "/admin/comments";

  // Chuẩn hóa kết quả API
  async function execute<T>(
    request: () => Promise<
      AxiosResponse<ApiResponse<T>>
    >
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

      if (isApiFailure(data)) {
        return {
          ...data,
          errors: Array.isArray(data.errors)
            ? data.errors
            : [],
        };
      }

      return failure(
        "INTERNAL_ERROR",
        "Phản hồi từ máy chủ không hợp lệ."
      );
    } catch (error) {
      if (isAxiosError(error)) {
        const data = error.response?.data;

        if (isApiFailure(data)) {
          return {
            ...data,
            errors: Array.isArray(data.errors)
              ? data.errors
              : [],
          };
        }

        if (!error.response) {
          return failure(
            "NETWORK_ERROR",
            "Không thể kết nối máy chủ. Vui lòng thử lại."
          );
        }
      }

      return failure(
        "INTERNAL_ERROR",
        "Không thể thực hiện thao tác quản trị."
      );
    }
  }

  // Kiểm tra ID trước khi gửi request
  async function withId<T>(
    id: string,
    field: string,
    request: (
      encodedId: string
    ) => Promise<AxiosResponse<ApiResponse<T>>>
  ): Promise<ApiResponse<T>> {
    if (
      typeof id !== "string" ||
      !OBJECT_ID.test(id)
    ) {
      return {
        ...failure(
          "VALIDATION_ERROR",
          "ID không hợp lệ."
        ),
        errors: [
          {
            field,
            message: "ID không hợp lệ.",
          },
        ],
      };
    }

    return execute(() =>
      request(
        encodeURIComponent(id.toLowerCase())
      )
    );
  }

  // GET /api/admin/posts
  async function listPosts(
    query: AdminPostListQuery = {},
    signal?: AbortSignal
  ) {
    return execute<Paged<AdminPostDto>>(
      () => client.get(postsPath, {
        params: query,
        signal,
      })
    );
  }

  // PATCH /api/admin/posts/:id/visibility
  async function updatePostVisibility(
    postId: string,
    payload: AdminPostVisibilityPayload
  ) {
    if (typeof payload?.isHidden !== "boolean") {
      return failure(
        "VALIDATION_ERROR",
        "Trạng thái hiển thị không hợp lệ."
      );
    }

    return withId<AdminPostDto>(
      postId,
      "postId",
      (id) => client.patch(
        `${postsPath}/${id}/visibility`,
        {
          isHidden: payload.isHidden,
        }
      )
    );
  }

  // DELETE /api/admin/posts/:id
  async function deletePost(postId: string) {
    return withId<DeletePostResult>(
      postId,
      "postId",
      (id) => client.delete(
        `${postsPath}/${id}`
      )
    );
  }

  // GET /api/admin/comments
  async function listComments(
    query: AdminCommentListQuery = {},
    signal?: AbortSignal
  ) {
    return execute<Paged<CommentDto>>(
      () => client.get(commentsPath, {
        params: query,
        signal,
      })
    );
  }

  // DELETE /api/admin/comments/:id
  async function deleteComment(
    commentId: string
  ) {
    return withId<DeleteCommentResult>(
      commentId,
      "commentId",
      (id) => client.delete(
        `${commentsPath}/${id}`
      )
    );
  }

  return {
    listPosts,
    updatePostVisibility,
    deletePost,
    listComments,
    deleteComment,
  };
}

export const adminContentService =
  createAdminContentService(apiClient);