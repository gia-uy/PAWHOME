import {
  isAxiosError,
  type AxiosInstance,
  type AxiosResponse,
} from "axios";

import { apiClient } from "@/lib/apiClient";

import type {
  ApiResponse,
  ApiFailure,
  OwnerPostDto,
  OwnerPostListQuery,
  CreatePostPayload,
  UpdatePostPayload,
  DeletePostResult,
  UpdatePostStatusPayload,
  Paged,
} from "@/types/post";

export interface OwnerPostService {
  listMine(
    query?: OwnerPostListQuery,
    signal?: AbortSignal
  ): Promise<ApiResponse<Paged<OwnerPostDto>>>;

  getMineById(
    id: string,
    signal?: AbortSignal
  ): Promise<ApiResponse<OwnerPostDto>>;

  createPost(
    payload: CreatePostPayload
  ): Promise<ApiResponse<OwnerPostDto>>;

  updatePost(
    id: string,
    payload: UpdatePostPayload
  ): Promise<ApiResponse<OwnerPostDto>>;

  deletePost(
    id: string
  ): Promise<ApiResponse<DeletePostResult>>;

  updatePostStatus(
  id: string,
  payload: UpdatePostStatusPayload
): Promise<ApiResponse<OwnerPostDto>>;
}

// Sử dụng Axios Client chung do TV2 bàn giao

export function createOwnerPostService(
  client: AxiosInstance,
  postsPath: string
): OwnerPostService {
  const path = postsPath.replace(/\/+$/, "");

  function postIdPath(id: string) {
    if (!/^[0-9a-fA-F]{24}$/.test(id)) {
      throw new Error("ID bài đăng không hợp lệ.");
    }

    return encodeURIComponent(id);
  }

  // Chuẩn hóa Axios response theo API Contract

  async function execute<T>(
    request: () => Promise<AxiosResponse<ApiResponse<T>>>
  ): Promise<ApiResponse<T>> {
    try {
      const response = await request();

      return response.data;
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
      }

      // Lỗi mạng hoặc response không đúng hợp đồng
      throw error;
    }
  }

  // GET /api/posts/mine

  async function listMine(
    query: OwnerPostListQuery = {},
    signal?: AbortSignal
  ) {
    return execute<Paged<OwnerPostDto>>(
      () => client.get(`${path}/mine`, {
        params: query,
        signal,
      })
    );
  }

  // GET /api/posts/mine/:id

  async function getMineById(
    id: string,
    signal?: AbortSignal
  ) {
    return execute<OwnerPostDto>(
      () => client.get(
        `${path}/mine/${postIdPath(id)}`,
        { signal }
      )
    );
  }

  // POST /api/posts

  async function createPost(
    payload: CreatePostPayload
  ) {
    return execute<OwnerPostDto>(
      () => client.post(path, payload)
    );
  }

  // PATCH /api/posts/:id

  async function updatePost(
    id: string,
    payload: UpdatePostPayload
  ) {
    return execute<OwnerPostDto>(
      () => client.patch(
        `${path}/${postIdPath(id)}`,
        payload
      )
    );
  }

  // PATCH /api/posts/:id/status
async function updatePostStatus(
  id: string,
  payload: UpdatePostStatusPayload
): Promise<ApiResponse<OwnerPostDto>> {
  if (!/^[0-9a-fA-F]{24}$/.test(id)) {
    return {
      success: false,
      data: null,
      code: "VALIDATION_ERROR",
      message: "ID bài đăng không hợp lệ.",
      errors: [{
        field: "id",
        message: "ID bài đăng không hợp lệ.",
      }],
    };
  }

  if (
    payload?.status !== "active" &&
    payload?.status !== "completed"
  ) {
    return {
      success: false,
      data: null,
      code: "VALIDATION_ERROR",
      message: "Trạng thái không hợp lệ.",
      errors: [{
        field: "status",
        message: "Trạng thái không hợp lệ.",
      }],
    };
  }

  try {
    const result = await execute<OwnerPostDto>(
      () => client.patch(
        `${path}/${postIdPath(id)}/status`,
        {
          status: payload.status,
        }
      )
    );

    if (result?.success === false) {
      return {
        ...result,
        errors: result.errors ?? [],
      };
    }

    if (
      result?.success === true &&
      typeof result.message === "string" &&
      typeof result.data?._id === "string" &&
      result.data._id.toLowerCase() ===
        id.toLowerCase() &&
      result.data.status === payload.status &&
      typeof result.data.isHidden === "boolean" &&
      result.data.deletedAt === null
    ) {
      return result;
    }
  } catch (error) {
    if (
      isAxiosError(error) &&
      !error.response
    ) {
      return {
        success: false,
        data: null,
        code: "NETWORK_ERROR",
        message:
          "Không thể kết nối máy chủ. Vui lòng thử lại.",
        errors: [],
      };
    }
  }

  return {
    success: false,
    data: null,
    code: "INTERNAL_ERROR",
    message:
      "Không thể cập nhật trạng thái bài đăng.",
    errors: [],
  };
}
  // DELETE /api/posts/:id

  async function deletePost(id: string) {
    return execute<DeletePostResult>(
      () => client.delete(
        `${path}/${postIdPath(id)}`
      )
    );
  }

    return {
    listMine,
    getMineById,
    createPost,
    updatePost,
    deletePost,
    updatePostStatus,
  };
}

export const ownerPostService = createOwnerPostService(
  apiClient,
  "/posts"
);
