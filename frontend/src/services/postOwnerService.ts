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
  };
}

export const ownerPostService = createOwnerPostService(
  apiClient,
  "/posts"
);