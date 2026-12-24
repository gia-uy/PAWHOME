/**
 * PawHome - SavedPost API Service
 * Contract v1.4, TV1-09 (Uy).
 * Uses the shared Axios client supplied by TV2.
 */

import {
  isAxiosError,
  isCancel,
  type AxiosInstance,
  type AxiosResponse,
} from "axios";

import { apiClient } from "@/lib/apiClient";

import type {
  ApiFailure,
  ApiResponse,
} from "@/types/post";

import type {
  SavedPostListQuery,
  SavedPostListResult,
  SavedPostService,
  SavedPostStatusDto,
} from "@/types/savedPost";

const OBJECT_ID = /^[0-9a-fA-F]{24}$/;

// Chuẩn hóa lỗi theo API Contract.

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

function isApiFailure(
  data: unknown,
): data is ApiFailure {
  if (!data || typeof data !== "object") {
    return false;
  }

  const value = data as Partial<ApiFailure>;

  return (
    value.success === false &&
    value.data === null &&
    typeof value.message === "string" &&
    typeof value.code === "string"
  );
}

// Kiểm tra cấu trúc dữ liệu phân trang trả về.

function isSavedList(
  data: SavedPostListResult,
): boolean {
  return (
    data != null &&
    Array.isArray(data.items) &&
    Number.isSafeInteger(data.page) &&
    data.page >= 1 &&
    Number.isSafeInteger(data.limit) &&
    data.limit >= 1 &&
    data.limit <= 50 &&
    Number.isSafeInteger(data.total) &&
    data.total >= 0 &&
    data.totalPages ===
      Math.ceil(data.total / data.limit) &&
    data.items.length <= data.limit
  );
}

// Kiểm tra trạng thái lưu bài trả về từ API.

function isSavedStatus(
  data: SavedPostStatusDto,
  postId: string,
  expected?: boolean,
): boolean {
  return (
    data != null &&
    data.postId === postId &&
    typeof data.isSaved === "boolean" &&
    (
      expected === undefined ||
      data.isSaved === expected
    )
  );
}

export function createSavedPostService(
  client: AxiosInstance,
  savedPostsPath = "/saved-posts",
): SavedPostService {

  const path = savedPostsPath
    .trim()
    .replace(/\/+$/, "");

  if (!path) {
    throw new Error(
      "SavedPost API path is required.",
    );
  }

  // Xử lý response và lỗi Axios.

  async function execute<T>(
    request: () => Promise<
      AxiosResponse<ApiResponse<T>>
    >,
    isValidData: (data: T) => boolean,
    fallback: string,
  ): Promise<ApiResponse<T>> {
    try {
      const response = await request();

      const result = response.data;

      if (
        result?.success === true &&
        typeof result.message === "string" &&
        isValidData(result.data)
      ) {
        return result;
      }

      if (isApiFailure(result)) {
        return result;
      }

      return failure(
        "INTERNAL_ERROR",
        "Phản hồi từ máy chủ không hợp lệ.",
      );

    } catch (error) {

      // Request bị hủy do đổi trang/tài khoản
      // sẽ được bỏ qua tại UI.

      if (isCancel(error)) {
        throw error;
      }

      if (isAxiosError<ApiFailure>(error)) {

        const data = error.response?.data;

        if (isApiFailure(data)) {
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
        fallback,
      );
    }
  }

  // Kiểm tra postId trước khi gọi API.

  async function withId<T>(
    id: string,
    request: (
      encodedId: string,
    ) => Promise<AxiosResponse<ApiResponse<T>>>,
    isValidData: (
      data: T,
      postId: string,
    ) => boolean,
    fallback: string,
  ): Promise<ApiResponse<T>> {

    if (
      typeof id !== "string" ||
      !OBJECT_ID.test(id)
    ) {
      return {
        ...failure(
          "VALIDATION_ERROR",
          "ID bài đăng không hợp lệ.",
        ),
        errors: [
          {
            field: "postId",
            message: "ID bài đăng không hợp lệ.",
          },
        ],
      };
    }

    const normalizedId = id.toLowerCase();

    return execute(
      () => request(
        encodeURIComponent(normalizedId),
      ),
      (data) =>
        isValidData(data, normalizedId),
      fallback,
    );
  }

  // GET /api/saved-posts

  async function listSavedPosts(
    query: SavedPostListQuery = {},
    signal?: AbortSignal,
  ): Promise<ApiResponse<SavedPostListResult>> {

    return execute(
      () =>
        client.get<ApiResponse<SavedPostListResult>>(
          path,
          {
            params: query,
            signal,
          },
        ),
      isSavedList,
      "Không thể tải danh sách bài đã lưu.",
    );
  }

  // GET /api/saved-posts/:postId

  async function getSavedPostStatus(
    postId: string,
    signal?: AbortSignal,
  ): Promise<ApiResponse<SavedPostStatusDto>> {

    return withId(
      postId,
      (id) =>
        client.get<ApiResponse<SavedPostStatusDto>>(
          `${path}/${id}`,
          { signal },
        ),
      (data, id) =>
        isSavedStatus(data, id),
      "Không thể kiểm tra trạng thái lưu bài.",
    );
  }

  // POST /api/saved-posts/:postId

  async function savePost(
    postId: string,
  ): Promise<ApiResponse<SavedPostStatusDto>> {

    return withId(
      postId,
      (id) =>
        client.post<ApiResponse<SavedPostStatusDto>>(
          `${path}/${id}`,
        ),
      (data, id) =>
        isSavedStatus(data, id, true),
      "Không thể lưu bài đăng. Vui lòng thử lại.",
    );
  }

  // DELETE /api/saved-posts/:postId

  async function unsavePost(
    postId: string,
  ): Promise<ApiResponse<SavedPostStatusDto>> {

    return withId(
      postId,
      (id) =>
        client.delete<ApiResponse<SavedPostStatusDto>>(
          `${path}/${id}`,
        ),
      (data, id) =>
        isSavedStatus(data, id, false),
      "Không thể bỏ lưu bài đăng. Vui lòng thử lại.",
    );
  }

  return {
    listSavedPosts,
    getSavedPostStatus,
    savePost,
    unsavePost,
  };
}

export const savedPostService = createSavedPostService(
  apiClient,
  "/saved-posts"
);