import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { createConversationService } from "../src/services/conversation.service.js";
import { getAvatarUrl } from "../src/services/user.service.js";

const ownerId = new mongoose.Types.ObjectId().toString();
const requesterId = new mongoose.Types.ObjectId().toString();
const strangerId = new mongoose.Types.ObjectId().toString();
const postId = new mongoose.Types.ObjectId().toString();
const chatId = new mongoose.Types.ObjectId().toString();
const clientMessageId = "20f80920-68b7-48b1-a7c0-8fd5c11c767e";

function fixture(options = {}) {
  const chat = { _id: chatId, postId, ownerId, requesterId, lastMessageId: null, lastMessageAt: null, createdAt: new Date(), updatedAt: new Date() };
  const rows = [];
  const chats = {
    findById: async () => chat,
    findOne: async () => null,
    create: async () => chat,
    updateOne: async () => ({ modifiedCount: 1 }),
  };
  const messages = {
    findOne: async (query) => rows.find((row) => row.clientMessageId === query.clientMessageId) ?? null,
    create: async ([input]) => { const row = { ...input, _id: new mongoose.Types.ObjectId(), readAt: null, createdAt: new Date() }; rows.push(row); return [row]; },
  };
  const users = { findById: async () => ({ _id: ownerId, isLocked: false, deletedAt: null }) };
  const post = { _id: postId, authorId: ownerId, status: "active", isHidden: false, deletedAt: null };
  const service = createConversationService({ getPostSummary: async () => post, chats, messages, users, transaction: async (fn) => fn({}), ...options });
  return { service, rows, post };
}

test("only members can read or send in a conversation", async () => {
  const { service } = fixture();
  await assert.rejects(service.member(chatId, strangerId), { status: 403, code: "FORBIDDEN" });
  await assert.rejects(service.send(chatId, strangerId, { type: "text", content: "Xin chào", clientMessageId }), { status: 403 });
});

test("successful text send emits once after commit and idempotent retry does not emit", async () => {
  let committed = false;
  const emitted = [];
  const transaction = async (fn) => { const row = await fn({}); committed = true; return row; };
  const events = { messageSent: async (_chat, message) => { assert.equal(committed, true); emitted.push(message._id); } };
  const { service } = fixture({ transaction, events });
  const input = { type: "text", content: "Chào bạn", clientMessageId };
  await service.send(chatId, requesterId, input);
  await service.send(chatId, requesterId, input);
  assert.equal(emitted.length, 1);
});

test("image send requires Upload Service and attaches one chat image in the message transaction", async () => {
  const imageId = new mongoose.Types.ObjectId().toString();
  const input = { type: "image", imageId, clientMessageId };
  const noUpload = fixture().service;
  await assert.rejects(noUpload.send(chatId, requesterId, input), { status: 503, code: "UPLOAD_NOT_AVAILABLE" });
  let attached;
  const uploadService = { attachUploads: async (options) => { attached = options; } };
  const { service, rows } = fixture({ uploadService });
  const sent = await service.send(chatId, requesterId, input);
  assert.equal(sent.imageId, imageId);
  assert.equal(sent.content, null);
  assert.equal(rows.length, 1);
  assert.deepEqual(attached.imageIds, [imageId]);
  assert.equal(attached.userId, requesterId);
  assert.equal(attached.purpose, "chat");
  await assert.rejects(service.send(chatId, requesterId, { ...input, imageId: new mongoose.Types.ObjectId().toString() }), { code: "MESSAGE_CONFLICT" });
});

test("text retry returns the same message and rejects a changed payload", async () => {
  const { service, rows } = fixture();
  const input = { type: "text", content: "Xin chào", clientMessageId };
  const first = await service.send(chatId, requesterId, input);
  const retry = await service.send(chatId, requesterId, input);
  assert.equal(rows.length, 1);
  assert.deepEqual(retry, first);
  await assert.rejects(service.send(chatId, requesterId, { ...input, content: "Khác" }), { status: 409, code: "MESSAGE_CONFLICT" });
});

test("a completed post cannot start a chat but an existing member can send", async () => {
  const { service, post } = fixture();
  post.status = "completed";
  await assert.rejects(service.open(postId, requesterId), { status: 409, code: "POST_NOT_AVAILABLE" });
  const sent = await service.send(chatId, requesterId, { type: "text", content: "Vẫn liên hệ", clientMessageId });
  assert.equal(sent.content, "Vẫn liên hệ");
});

test("history requires membership and returns older messages in chronological order", async () => {
  const ids = Array.from({ length: 3 }, () => new mongoose.Types.ObjectId());
  const rows = ids.map((id, index) => ({ _id: id, conversationId: chatId, senderId: ownerId, type: "text", content: String(index), clientMessageId, readAt: null, createdAt: new Date(1000 + index * 1000) }));
  const chat = { _id: chatId, ownerId, requesterId };
  const messages = {
    findOne: async ({ _id }) => rows.find((row) => String(row._id) === String(_id)) ?? null,
    find: () => ({ sort: () => ({ limit: async () => [...rows].reverse() }) }),
  };
  const service = createConversationService({ getPostSummary: async () => null, chats: { findById: async () => chat }, messages });
  await assert.rejects(service.history(chatId, strangerId), { status: 403 });
  const page = await service.history(chatId, requesterId, undefined, 2);
  assert.deepEqual(page.items.map((item) => item.content), ["1", "2"]);
  assert.equal(page.hasMore, true);
  assert.equal(page.nextBeforeId, String(ids[1]));
  await assert.rejects(service.history(chatId, requesterId, strangerId, 2), { status: 400 });
});

test("mark read only targets received unread messages through the selected anchor", async () => {
  const anchorId = new mongoose.Types.ObjectId().toString();
  const anchor = { _id: anchorId, conversationId: chatId, senderId: ownerId, createdAt: new Date() };
  let updateFilter;
  const messages = {
    findOne: async () => anchor,
    updateMany: async (filter) => { updateFilter = filter; },
    countDocuments: async () => 0,
  };
  const chats = { findById: async () => ({ _id: chatId, ownerId, requesterId }), find: () => ({ select: () => ({ lean: async () => [{ _id: chatId }] }) }) };
  const service = createConversationService({ getPostSummary: async () => null, chats, messages });
  await assert.rejects(service.markRead(chatId, strangerId, anchorId), { status: 403 });
  const result = await service.markRead(chatId, requesterId, anchorId);
  assert.equal(result.unreadCount, 0);
  assert.equal(String(updateFilter.conversationId), chatId);
  assert.equal(String(updateFilter.senderId.$ne), requesterId);
  assert.equal(updateFilter.readAt, null);
  assert.equal(String(updateFilter.$or[1]._id.$lte), anchorId);
});

test("conversation list uses last message time or creation time before pagination", async () => {
  let stages;
  const chats = {
    countDocuments: async () => 0,
    aggregate: async (pipeline) => { stages = pipeline; return []; },
  };
  const service = createConversationService({ getPostSummary: async () => null, chats });
  const result = await service.list(requesterId, 2, 10);
  assert.deepEqual(result, { items: [], page: 2, limit: 10, total: 0, totalPages: 0 });
  assert.deepEqual(stages[1].$addFields.sortAt.$ifNull, ["$lastMessageAt", "$createdAt"]);
  assert.deepEqual(stages[2].$sort, { sortAt: -1, _id: -1 });
  assert.equal(stages[3].$skip, 10);
});

test("avatar URL comes from the user's attached avatar upload", async () => {
  const avatarId = new mongoose.Types.ObjectId();
  const user = { _id: new mongoose.Types.ObjectId(), avatarId };
  let filter;
  const uploads = { findOne: async (query) => { filter = query; return { url: "https://res.cloudinary.com/example/avatar.jpg" }; } };
  assert.equal(await getAvatarUrl(user, uploads), "https://res.cloudinary.com/example/avatar.jpg");
  assert.deepEqual(filter, { _id: avatarId, uploadedBy: user._id, purpose: "avatar", status: "attached" });
  assert.equal(await getAvatarUrl({ ...user, avatarId: null }, uploads), null);
  uploads.findOne = async () => null;
  assert.equal(await getAvatarUrl(user, uploads), null);
});

test("conversation detail and list expose the other user's avatar", async () => {
  const chat = { _id: chatId, postId, ownerId, requesterId, lastMessageId: null, lastMessageAt: null, createdAt: new Date(), updatedAt: new Date() };
  const chats = { findById: async () => chat, countDocuments: async () => 1, aggregate: async () => [chat] };
  const messages = { countDocuments: async () => 0 };
  const users = { findById: async () => ({ _id: ownerId, name: "Chủ bài", avatarId: new mongoose.Types.ObjectId(), isLocked: false, deletedAt: null }) };
  const avatarUrl = "https://res.cloudinary.com/example/avatar.jpg";
  const service = createConversationService({ getPostSummary: async () => null, chats, messages, users, getAvatarUrl: async () => avatarUrl });
  assert.equal((await service.detail(chatId, requesterId)).otherUser.avatarUrl, avatarUrl);
  assert.equal((await service.list(requesterId)).items[0].otherUser.avatarUrl, avatarUrl);
});

test("chat image access requires an active account and conversation membership", async () => {
  const imageId = new mongoose.Types.ObjectId().toString();
  const row = { imageId, conversationId: chatId };
  const chats = { findById: async () => ({ _id: chatId, ownerId, requesterId }) };
  const messages = { findOne: async () => row };
  const users = { findById: async (id) => ({ _id: id, isEmailVerified: true, isLocked: false, deletedAt: null }) };
  const service = createConversationService({ getPostSummary: async () => null, chats, messages, users });
  assert.equal(await service.canAccessChatImage({ imageId, userId: requesterId }), true);
  assert.equal(await service.canAccessChatImage({ imageId, userId: strangerId }), false);
  users.findById = async () => ({ isEmailVerified: true, isLocked: true, deletedAt: null });
  assert.equal(await service.canAccessChatImage({ imageId, userId: requesterId }), false);
});
