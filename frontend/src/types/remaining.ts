import type { UserProfile } from "./auth";

export type ID = string;
export type Paged<T> = { items: T[]; page: number; limit: number; total: number; totalPages: number };
export type ProfilePatch = { name?: string; avatarId?: ID | null; phone?: string | null; bio?: string | null; city?: string | null; area?: string | null };
export type AdminUser = UserProfile & { isLocked: boolean; deletedAt: string | null; createdAt: string; updatedAt: string };
export type UserMini = Pick<UserProfile, "_id" | "name" | "avatarUrl">;
export type PostSummary = { _id: ID; authorId: ID; title: string; coverUrl: string | null; type: string; status: string; isHidden: boolean; deletedAt: string | null };
export type MessageDto = { _id: ID; conversationId: ID; senderId: ID; type: "text" | "image"; content: string | null; imageId: ID | null; clientMessageId: string; readAt: string | null; createdAt: string };
export type ConversationDto = { _id: ID; postId: ID; ownerId: ID; requesterId: ID; otherUser: UserMini; post: PostSummary | null; lastMessage: MessageDto | null; lastMessageAt: string | null; unreadCount: number; canSend: boolean; blockedReason: string | null; createdAt: string; updatedAt: string };
export type MessagePage = { items: MessageDto[]; nextBeforeId: ID | null; hasMore: boolean };
export type ReportReason = "misleading" | "scam" | "inappropriate" | "animal_abuse" | "spam" | "commercial" | "other";
export type ReportStatus = "pending" | "resolved" | "rejected";
export type ReportDto = { _id: ID; postId: ID; reason: ReportReason; description: string | null; status: ReportStatus; createdAt: string; resolutionNote: string | null; resolvedAt: string | null };
export type AdminReport = ReportDto & { reporter: UserMini | null; post: PostSummary | null; resolvedBy: ID | null; deletedAt: string | null; updatedAt: string };
