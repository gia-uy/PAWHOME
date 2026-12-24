import mongoose from "mongoose";
import { Conversation } from "../models/conversation.model.js";
import { Message } from "../models/message.model.js";
import { User } from "../models/user.model.js";
import { AppError } from "../utils/appError.js";
import { getAvatarUrl as resolveAvatarUrl } from "./user.service.js";

const validId = (value) => typeof value === "string" && /^[a-f0-9]{24}$/i.test(value);
const bad = (field) => new AppError(400, "VALIDATION_ERROR", "Dữ liệu không hợp lệ.", [{ field, message: "Giá trị không hợp lệ." }]);
const messageDto = (m) => ({ _id: String(m._id), conversationId: String(m.conversationId), senderId: String(m.senderId), type: m.type, content: m.content ?? null, imageId: m.imageId ? String(m.imageId) : null, clientMessageId: m.clientMessageId, readAt: m.readAt?.toISOString() ?? null, createdAt: m.createdAt.toISOString() });

export function createConversationService({ getPostSummary, chats = Conversation, messages = Message, users = User, getAvatarUrl = resolveAvatarUrl, transaction = (fn) => mongoose.connection.transaction(fn), events = null, uploadService = null }) {
  if (typeof getPostSummary !== "function") throw new TypeError("getPostSummary is required");
  async function member(chatId, userId) {
    if (!validId(chatId)) throw bad("id");
    const chat = await chats.findById(chatId);
    if (!chat) throw new AppError(404, "NOT_FOUND", "Không tìm thấy cuộc trò chuyện.");
    if (![String(chat.ownerId), String(chat.requesterId)].includes(userId)) throw new AppError(403, "FORBIDDEN", "Không có quyền truy cập cuộc trò chuyện.");
    return chat;
  }
  async function open(postId, userId) {
    if (!validId(postId)) throw bad("postId");
    const post = await getPostSummary(postId);
    if (!post) throw new AppError(404, "NOT_FOUND", "Không tìm thấy bài đăng.");
    if (String(post.authorId) === userId) throw new AppError(403, "SELF_CHAT", "Không thể nhắn tin cho chính mình.");
    const key = { postId, ownerId: post.authorId, requesterId: userId };
    const prior = await chats.findOne(key);
    if (prior) return { conversationId: String(prior._id), isNew: false };
    if (post.status === "completed" || post.isHidden || post.deletedAt) throw new AppError(409, "POST_NOT_AVAILABLE", "Bài đăng không thể mở chat mới.");
    const owner = await users.findById(post.authorId);
    if (!owner || owner.isLocked || owner.deletedAt) throw new AppError(409, "USER_NOT_AVAILABLE", "Người đăng không thể nhận tin nhắn.");
    try { const chat = await chats.create(key); return { conversationId: String(chat._id), isNew: true }; }
    catch (error) { if (error.code !== 11000) throw error; const chat = await chats.findOne(key); return { conversationId: String(chat._id), isNew: false }; }
  }
  async function send(chatId, userId, input) {
    const chat = await member(chatId, userId);
    if (!input || typeof input !== "object" || Object.keys(input).some((key) => !["type", "content", "imageId", "clientMessageId"].includes(key))) throw bad("message");
    if (input.type === "text") {
      if (typeof input.content !== "string" || !input.content.trim() || input.content.length > 2000 || input.imageId != null) throw bad("content");
    } else if (input.type === "image") {
      if (!validId(input.imageId) || input.content != null) throw bad("imageId");
      if (!uploadService?.attachUploads) throw new AppError(503, "UPLOAD_NOT_AVAILABLE", "Dịch vụ ảnh chat chưa sẵn sàng.");
    } else throw bad("type");
    if (typeof input.clientMessageId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(input.clientMessageId)) throw bad("clientMessageId");
    const key = { conversationId: chat._id, senderId: userId, clientMessageId: input.clientMessageId };
    const prior = await messages.findOne(key);
    const content = input.type === "text" ? input.content.trim() : null;
    const same = (row) => row && row.type === input.type && row.content === content && String(row.imageId ?? "") === String(input.imageId ?? "");
    if (prior) { if (!same(prior)) throw new AppError(409, "MESSAGE_CONFLICT", "Mã tin nhắn đã dùng cho nội dung khác."); return messageDto(prior); }
    const post = await getPostSummary(String(chat.postId));
    const other = await users.findById(String(chat.ownerId) === userId ? chat.requesterId : chat.ownerId);
    if (!post || post.isHidden || post.deletedAt || !other || other.isLocked || other.deletedAt) throw new AppError(409, "CHAT_BLOCKED", "Không thể gửi tin nhắn lúc này.");
    try { const row = await transaction(async (session) => {
      if (input.type === "image") await uploadService.attachUploads({ imageIds: [input.imageId], userId, purpose: "chat", session });
      const [created] = await messages.create([{ ...key, type: input.type, content, imageId: input.type === "image" ? input.imageId : null }], { session });
      await chats.updateOne({ _id: chat._id }, { $set: { lastMessageId: created._id, lastMessageAt: created.createdAt } }, { session });
      return created;
    }); const result = messageDto(row); try { await events?.messageSent?.(chat, result, { detail, unreadCount }); } catch { console.error("Chat realtime publish failed."); } return result; }
    catch (error) { if (error.code !== 11000) throw error; const row = await messages.findOne(key); if (!same(row)) throw new AppError(409, "MESSAGE_CONFLICT", "Mã tin nhắn đã dùng cho nội dung khác."); return messageDto(row); }
  }
  async function history(chatId, userId, beforeId, limit = 30) {
    const chat = await member(chatId, userId);
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw bad("limit");
    const query = { conversationId: chat._id };
    if (beforeId) { if (!validId(beforeId)) throw bad("beforeId"); const anchor = await messages.findOne({ _id: beforeId, conversationId: chat._id }); if (!anchor) throw bad("beforeId"); query.$or = [{ createdAt: { $lt: anchor.createdAt } }, { createdAt: anchor.createdAt, _id: { $lt: anchor._id } }]; }
    const rows = await messages.find(query).sort({ createdAt: -1, _id: -1 }).limit(limit + 1);
    const hasMore = rows.length > limit; const items = rows.slice(0, limit).reverse().map(messageDto);
    return { items, nextBeforeId: hasMore ? items[0]._id : null, hasMore };
  }
  async function unreadCount(userId, chatId = null) {
    const filter = { senderId: { $ne: new mongoose.Types.ObjectId(userId) }, readAt: null };
    if (chatId) filter.conversationId = new mongoose.Types.ObjectId(chatId);
    else {
      const owned = await chats.find({ $or: [{ ownerId: userId }, { requesterId: userId }] }).select("_id").lean();
      filter.conversationId = { $in: owned.map((row) => row._id) };
    }
    return messages.countDocuments(filter);
  }
  async function detailFor(chat, userId) {
    const otherId = String(chat.ownerId) === userId ? chat.requesterId : chat.ownerId;
    const [other, post, lastMessage, unread] = await Promise.all([
      users.findById(otherId), getPostSummary(String(chat.postId)), chat.lastMessageId ? messages.findById(chat.lastMessageId) : null, unreadCount(userId, String(chat._id)),
    ]);
    const blockedReason = !other || other.isLocked || other.deletedAt ? "USER_NOT_AVAILABLE" : !post || post.isHidden || post.deletedAt ? "POST_NOT_AVAILABLE" : null;
    const safePost = post && (post.isHidden || post.deletedAt) ? { _id: String(post._id), authorId: String(post.authorId), type: post.type, status: post.status, isHidden: post.isHidden, deletedAt: post.deletedAt, title: "Bài đăng không còn công khai", coverUrl: null } : post;
    const avatarUrl = other && !other.deletedAt ? await getAvatarUrl(other) : null;
    return { _id: String(chat._id), postId: String(chat.postId), ownerId: String(chat.ownerId), requesterId: String(chat.requesterId), otherUser: other ? { _id: String(other._id), name: other.name, avatarUrl } : { _id: String(otherId), name: "Tài khoản không còn khả dụng", avatarUrl: null }, post: safePost, lastMessage: lastMessage ? messageDto(lastMessage) : null, lastMessageAt: chat.lastMessageAt?.toISOString() ?? null, unreadCount: unread, canSend: !blockedReason, blockedReason, createdAt: chat.createdAt.toISOString(), updatedAt: chat.updatedAt.toISOString() };
  }
  async function detail(chatId, userId) { return detailFor(await member(chatId, userId), userId); }
  async function list(userId, page = 1, limit = 20) {
    if (!Number.isInteger(page) || page < 1) throw bad("page");
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw bad("limit");
    const query = { $or: [{ ownerId: userId }, { requesterId: userId }] };
    const [total, rows] = await Promise.all([chats.countDocuments(query), chats.aggregate([
      { $match: { $or: [{ ownerId: new mongoose.Types.ObjectId(userId) }, { requesterId: new mongoose.Types.ObjectId(userId) }] } },
      { $addFields: { sortAt: { $ifNull: ["$lastMessageAt", "$createdAt"] } } },
      { $sort: { sortAt: -1, _id: -1 } },
      { $skip: (page - 1) * limit }, { $limit: limit },
    ])]);
    return { items: await Promise.all(rows.map((chat) => detailFor(chat, userId))), page, limit, total, totalPages: Math.ceil(total / limit) };
  }
  async function markRead(chatId, userId, lastReadMessageId) {
    const chat = await member(chatId, userId);
    if (!validId(lastReadMessageId)) throw bad("lastReadMessageId");
    const anchor = await messages.findOne({ _id: lastReadMessageId, conversationId: chat._id });
    if (!anchor) throw bad("lastReadMessageId");
    const readAt = new Date();
    const changed = await messages.updateMany({ conversationId: chat._id, senderId: { $ne: new mongoose.Types.ObjectId(userId) }, readAt: null, $or: [{ createdAt: { $lt: anchor.createdAt } }, { createdAt: anchor.createdAt, _id: { $lte: anchor._id } }] }, { $set: { readAt } });
    const result = { conversationId: String(chat._id), lastReadMessageId, readAt: readAt.toISOString(), unreadCount: await unreadCount(userId, chatId), totalUnreadCount: await unreadCount(userId) };
    if (changed?.modifiedCount > 0) try { await events?.messageRead?.(chat, userId, result, { detail, unreadCount }); } catch { console.error("Chat realtime publish failed."); }
    return result;
  }
  async function canAccessChatImage({ imageId, userId }) {
    if (!validId(imageId) || !validId(userId)) return false;
    const user = await users.findById(userId);
    if (!user || user.deletedAt || user.isLocked || !user.isEmailVerified) return false;
    const row = await messages.findOne({ imageId });
    if (!row) return false;
    try { await member(String(row.conversationId), userId); return true; } catch { return false; }
  }
  return { open, member, send, history, list, detail, markRead, unreadCount, canAccessChatImage,
    setUploadService(service) { uploadService = service; } };
}

let boundConversationService = null;
export function bindConversationService(service) { boundConversationService = service; }
export async function canAccessChatImage(input) {
  if (!boundConversationService) return false;
  return boundConversationService.canAccessChatImage(input);
}
