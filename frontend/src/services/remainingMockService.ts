import type { ApiResult, UserProfile } from "@/types/auth";
import type { AdminReport, AdminUser, ConversationDto, ID, MessageDto, MessagePage, Paged, ProfilePatch, ReportDto, ReportReason } from "@/types/remaining";
import { mockAdmin, mockAdminReports, mockConversations, mockMessages, mockReports, mockUser, mockUsers } from "@/mocks/remaining.mock";

const failure = <T>(code: string, message: string): ApiResult<T> => ({ success: false, data: null, code, message, errors: [] });
const success = <T>(data: T): ApiResult<T> => ({ success: true, data, message: "Thành công" });
const enabled = () => process.env.NODE_ENV !== "production";
const gate = <T>(value: T): ApiResult<T> => enabled() ? success(value) : failure("MOCK_DISABLED", "Bản xem thử không hoạt động trên production.");
const page = <T>(items: T[], index = 1, limit = 10): Paged<T> => ({ items: items.slice((index - 1) * limit, index * limit), page: index, limit, total: items.length, totalPages: Math.max(1, Math.ceil(items.length / limit)) });
let profile = { ...mockUser };
const users = mockUsers.map((item) => ({ ...item }));
const reports = mockAdminReports.map((item) => ({ ...item }));
let messages = mockMessages.map((item) => ({ ...item }));

export const remainingMockService = {
  getProfile: async (): Promise<ApiResult<UserProfile>> => gate({ ...profile }),
  updateProfile: async (input: ProfilePatch): Promise<ApiResult<UserProfile>> => {
    if (!enabled()) return gate(profile);
    profile = { ...profile, ...input };
    return success({ ...profile });
  },
  changePassword: async (input: { currentPassword: string; newPassword: string; confirmPassword: string }): Promise<ApiResult<null>> => {
    if (!enabled()) return gate(null);
    if (!input.currentPassword || input.newPassword !== input.confirmPassword) return failure("VALIDATION_ERROR", "Kiểm tra lại mật khẩu.");
    return success(null);
  },
  getMineReports: async (index = 1): Promise<ApiResult<Paged<ReportDto>>> => gate(page(mockReports, index)),
  getConversations: async (index = 1): Promise<ApiResult<Paged<ConversationDto>>> => gate(page(mockConversations, index)),
  getConversation: async (id: ID): Promise<ApiResult<ConversationDto>> => {
    const item = mockConversations.find((conversation) => conversation._id === id);
    return item ? gate(item) : failure("NOT_FOUND", "Không tìm thấy cuộc trò chuyện.");
  },
  getMessages: async (id: ID, beforeId?: ID): Promise<ApiResult<MessagePage>> => {
    if (!enabled()) return gate({ items: [], nextBeforeId: null, hasMore: false });
    const filtered = messages.filter((message) => message.conversationId === id);
    const end = beforeId ? filtered.findIndex((message) => message._id === beforeId) : filtered.length;
    if (end < 0) return failure("VALIDATION_ERROR", "Mốc tin nhắn không hợp lệ.");
    const items = filtered.slice(Math.max(0, end - 30), end);
    return success({ items, nextBeforeId: end > 30 ? items[0]._id : null, hasMore: end > 30 });
  },
  markRead: async (id: ID, lastReadMessageId: ID): Promise<ApiResult<{ conversationId: ID; lastReadMessageId: ID; readAt: string; unreadCount: number; totalUnreadCount: number }>> => {
    if (!enabled()) return gate({ conversationId: id, lastReadMessageId, readAt: "", unreadCount: 0, totalUnreadCount: 0 });
    const conversation = mockConversations.find((item) => item._id === id);
    const boundary = messages.findIndex((item) => item._id === lastReadMessageId && item.conversationId === id);
    if (!conversation || boundary < 0) return failure("NOT_FOUND", "Không tìm thấy tin nhắn trong cuộc trò chuyện.");
    const readAt = new Date().toISOString();
    messages = messages.map((item, index) => index <= boundary && item.conversationId === id && item.senderId !== mockUser._id && !item.readAt ? { ...item, readAt } : item);
    conversation.unreadCount = messages.filter((item) => item.conversationId === id && item.senderId !== mockUser._id && !item.readAt).length;
    return success({ conversationId: id, lastReadMessageId, readAt, unreadCount: conversation.unreadCount, totalUnreadCount: mockConversations.reduce((sum, item) => sum + item.unreadCount, 0) });
  },
  sendMessage: async (id: ID, input: { type: "text"; content: string; clientMessageId: string }): Promise<ApiResult<MessageDto>> => {
    if (!enabled()) return gate(messages[0]);
    if (!mockConversations.some((item) => item._id === id)) return failure("NOT_FOUND", "Không tìm thấy cuộc trò chuyện.");
    const old = messages.find((message) => message.conversationId === id && message.clientMessageId === input.clientMessageId);
    if (old) return old.content === input.content ? success(old) : failure("CONFLICT", "Mã gửi đã được dùng với nội dung khác.");
    if (!input.content.trim() || input.content.length > 2000) return failure("VALIDATION_ERROR", "Tin nhắn phải từ 1 đến 2000 ký tự.");
    const message: MessageDto = { _id: crypto.randomUUID().replaceAll("-", "").slice(0, 24), conversationId: id, senderId: mockUser._id, type: "text", content: input.content, imageId: null, clientMessageId: input.clientMessageId, readAt: null, createdAt: new Date().toISOString() };
    messages = [...messages, message];
    return success(message);
  },
  getAdminUsers: async (keyword = "", locked = "all", index = 1): Promise<ApiResult<Paged<AdminUser>>> => gate(page(users.filter((user) => `${user.name} ${user.email}`.toLowerCase().includes(keyword.toLowerCase()) && (locked === "all" || String(user.isLocked) === locked) && !user.deletedAt), index)),
  setUserLock: async (id: ID, isLocked: boolean): Promise<ApiResult<AdminUser>> => {
    if (!enabled()) return gate(users[0]);
    if (id === mockAdmin._id) return failure("FORBIDDEN", "Không thể khóa tài khoản của chính mình.");
    const user = users.find((item) => item._id === id && !item.deletedAt);
    if (!user) return failure("NOT_FOUND", "Không tìm thấy người dùng.");
    user.isLocked = isLocked;
    return success({ ...user });
  },
  deleteUser: async (id: ID): Promise<ApiResult<{ userId: ID; deleted: true }>> => {
    if (!enabled()) return gate({ userId: id, deleted: true });
    if (id === mockAdmin._id) return failure("FORBIDDEN", "Không thể xóa tài khoản của chính mình.");
    const user = users.find((item) => item._id === id && !item.deletedAt);
    if (!user) return failure("NOT_FOUND", "Không tìm thấy người dùng.");
    user.deletedAt = new Date().toISOString();
    return success({ userId: id, deleted: true });
  },
  getAdminReports: async (reason = "all", status = "all", index = 1): Promise<ApiResult<Paged<AdminReport>>> => gate(page(reports.filter((report) => !report.deletedAt && (reason === "all" || report.reason === reason) && (status === "all" || report.status === status)), index)),
  processReport: async (id: ID, input: { status: "resolved" | "rejected"; action: "none" | "hide_post" | "delete_post"; resolutionNote: string }): Promise<ApiResult<AdminReport>> => {
    if (!enabled()) return gate(reports[0]);
    const report = reports.find((item) => item._id === id && !item.deletedAt);
    if (!report) return failure("NOT_FOUND", "Không tìm thấy báo cáo.");
    if (report.status !== "pending" || (input.status === "rejected" && input.action !== "none")) return failure("CONFLICT", "Thao tác không hợp lệ.");
    report.status = input.status;
    report.resolutionNote = input.resolutionNote;
    report.resolvedAt = new Date().toISOString();
    return success({ ...report });
  },
  deleteReport: async (id: ID): Promise<ApiResult<{ reportId: ID; deleted: true }>> => {
    if (!enabled()) return gate({ reportId: id, deleted: true });
    const report = reports.find((item) => item._id === id && !item.deletedAt);
    if (!report) return failure("NOT_FOUND", "Không tìm thấy báo cáo.");
    if (report.status === "pending") return failure("CONFLICT", "Cần xử lý báo cáo trước khi xóa.");
    report.deletedAt = new Date().toISOString();
    return success({ reportId: id, deleted: true });
  },
  createReport: async (postId: ID, reason: ReportReason, description: string): Promise<ApiResult<ReportDto>> => {
    if (!enabled()) return gate(mockReports[0]);
    if (reason === "other" && !description.trim()) return failure("VALIDATION_ERROR", "Vui lòng mô tả lý do khác.");
    if (description.length > 500) return failure("VALIDATION_ERROR", "Mô tả tối đa 500 ký tự.");
    if (mockReports.some((item) => item.postId === postId && item.status === "pending")) return failure("CONFLICT", "Bạn đã có báo cáo đang chờ xử lý cho bài này.");
    const report: ReportDto = { _id: crypto.randomUUID().replaceAll("-", "").slice(0, 24), postId, reason, description: description || null, status: "pending", createdAt: new Date().toISOString(), resolutionNote: null, resolvedAt: null };
    mockReports.push(report);
    return success(report);
  },
};
