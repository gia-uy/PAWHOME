import type { UserProfile } from "@/types/auth";
import type { AdminReport, AdminUser, ConversationDto, MessageDto, ReportDto } from "@/types/remaining";

const now = "2026-12-13T08:00:00.000Z";
export const mockUser: UserProfile = { _id: "111111111111111111111111", name: "Diệp Nguyễn", email: "diep@example.test", avatarId: null, avatarUrl: null, phone: null, bio: "Yêu thú cưng và những mái nhà mới.", city: null, area: null, role: "user", isEmailVerified: true };
export const mockAdmin: UserProfile = { ...mockUser, _id: "222222222222222222222222", name: "Quản trị viên", role: "admin" };
export const mockUsers: AdminUser[] = [
  { ...mockAdmin, isLocked: false, deletedAt: null, createdAt: now, updatedAt: now },
  { ...mockUser, isLocked: false, deletedAt: null, createdAt: now, updatedAt: now },
  { ...mockUser, _id: "333333333333333333333333", name: "Minh Anh", email: "minh@example.test", isLocked: true, deletedAt: null, createdAt: now, updatedAt: now },
];
export const mockMessages: MessageDto[] = [
  { _id: "666666666666666666666661", conversationId: "444444444444444444444444", senderId: mockUser._id, type: "text", content: "Chào bạn, bé mèo còn cần tìm nhà không?", imageId: null, clientMessageId: "550e8400-e29b-41d4-a716-446655440001", readAt: now, createdAt: now },
  { _id: "666666666666666666666662", conversationId: "444444444444444444444444", senderId: "333333333333333333333333", type: "text", content: "Chào bạn, mình vẫn đang tìm nhà cho bé.", imageId: null, clientMessageId: "550e8400-e29b-41d4-a716-446655440002", readAt: null, createdAt: now },
];
export const mockConversations: ConversationDto[] = [{ _id: "444444444444444444444444", postId: "555555555555555555555555", ownerId: "333333333333333333333333", requesterId: mockUser._id, otherUser: { _id: "333333333333333333333333", name: "Minh Anh", avatarUrl: null }, post: { _id: "555555555555555555555555", authorId: "333333333333333333333333", title: "Tìm nhà cho bé Miu", coverUrl: null, type: "adoption", status: "active", isHidden: false, deletedAt: null }, lastMessage: mockMessages[1], lastMessageAt: now, unreadCount: 1, canSend: true, blockedReason: null, createdAt: now, updatedAt: now }];
export const mockReports: ReportDto[] = [{ _id: "777777777777777777777777", postId: "555555555555555555555555", reason: "scam", description: "Thông tin cần kiểm tra.", status: "pending", createdAt: now, resolutionNote: null, resolvedAt: null }];
export const mockAdminReports: AdminReport[] = mockReports.map((report) => ({ ...report, reporter: { _id: mockUser._id, name: mockUser.name, avatarUrl: null }, post: mockConversations[0].post, resolvedBy: null, deletedAt: null, updatedAt: now }));
