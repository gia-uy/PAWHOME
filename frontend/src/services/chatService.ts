import type { ApiResult } from "@/types/auth";
import type { ConversationDto, ID, MessageDto, MessagePage, Paged } from "@/types/remaining";
import { getApi, patchApi, requestApi } from "@/lib/apiClient";

const root = "/conversations";
const validId = (id: string) => /^[0-9a-f]{24}$/i.test(id);
const invalid = <T>(): ApiResult<T> => ({ success: false, data: null, code: "VALIDATION_ERROR", message: "ID không hợp lệ.", errors: [] });

export function openConversation(postId: ID): Promise<ApiResult<{ conversationId: ID; isNew: boolean }>> {
  return validId(postId) ? requestApi(`${root}`, { postId }) : Promise.resolve(invalid());
}
export function getConversations(page = 1, limit = 20): Promise<ApiResult<Paged<ConversationDto>>> {
  return getApi(`${root}?page=${page}&limit=${limit}`);
}
export function getConversation(id: ID): Promise<ApiResult<ConversationDto>> {
  return validId(id) ? getApi(`${root}/${id}`) : Promise.resolve(invalid());
}
export function getMessages(id: ID, beforeId?: ID, limit = 30): Promise<ApiResult<MessagePage>> {
  if (!validId(id) || (beforeId && !validId(beforeId))) return Promise.resolve(invalid());
  const query = new URLSearchParams({ limit: String(limit) });
  if (beforeId) query.set("beforeId", beforeId);
  return getApi(`${root}/${id}/messages?${query}`);
}
export function sendTextMessage(id: ID, content: string, clientMessageId: string): Promise<ApiResult<MessageDto>> {
  return validId(id) ? requestApi(`${root}/${id}/messages`, { type: "text", content, clientMessageId }) : Promise.resolve(invalid());
}
export function sendImageMessage(id: ID, imageId: ID, clientMessageId: string): Promise<ApiResult<MessageDto>> {
  return validId(id) && validId(imageId) ? requestApi(`${root}/${id}/messages`, { type: "image", imageId, clientMessageId }) : Promise.resolve(invalid());
}
export function markConversationRead(id: ID, lastReadMessageId: ID): Promise<ApiResult<{ conversationId: ID; lastReadMessageId: ID; readAt: string; unreadCount: number; totalUnreadCount: number }>> {
  return validId(id) && validId(lastReadMessageId) ? patchApi(`${root}/${id}/read`, { lastReadMessageId }) : Promise.resolve(invalid());
}
export function getUnreadCount(): Promise<ApiResult<{ unreadCount: number }>> {
  return getApi(`${root}/unread-count`);
}
