/**
 * PawHome - Post contact interfaces
 * Contract v1.4, TV1-10 (Uy).
 */

import type { ApiResponse } from "./post";

// Dữ liệu trả về khi mở cuộc trò chuyện

export interface OpenConversationResult {
  conversationId: string;
  isNew: boolean;
}

// Interface tương thích hàm openConversation của TV2

export type OpenConversation = (
  postId: string,
) => Promise<ApiResponse<OpenConversationResult>>;