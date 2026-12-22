/**
 * PawHome - SavedPost Types
 * Contract v1.4, TV1-09 (Uy).
 */

import type {
  ApiResponse,
  Paged,
  PostDto,
} from "./post";

export interface SavedPostDto {
  _id: string;
  post: PostDto;
  createdAt: string;
}

export interface SavedPostStatusDto {
  postId: string;
  isSaved: boolean;
}

export interface SavedPostListQuery {
  page?: number;
  limit?: number;
}

export type SavedPostListResult = Paged<SavedPostDto>;

// Interface dùng chung cho Mock API và API thật.
export interface SavedPostService {
  listSavedPosts(
    query?: SavedPostListQuery,
    signal?: AbortSignal,
  ): Promise<ApiResponse<SavedPostListResult>>;

  getSavedPostStatus(
    postId: string,
    signal?: AbortSignal,
  ): Promise<ApiResponse<SavedPostStatusDto>>;

  savePost(
    postId: string,
  ): Promise<ApiResponse<SavedPostStatusDto>>;

  unsavePost(
    postId: string,
  ): Promise<ApiResponse<SavedPostStatusDto>>;
}