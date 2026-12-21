import test from "node:test";
import assert from "node:assert/strict";
import { createChatEvents } from "../src/services/chat-events.service.js";

test("realtime publisher targets chat room and personalized user rooms", async () => {
  const emitted = [];
  const io = { to(room) { return { emit(event, payload) { emitted.push({ room, event, payload }); } }; } };
  const events = createChatEvents();
  events.attach(io);
  const chat = { _id: "chat", ownerId: "owner", requesterId: "requester" };
  const service = { detail: async (_chatId, userId) => ({ otherUser: userId === "owner" ? "requester" : "owner" }), unreadCount: async (userId) => userId === "owner" ? 1 : 0 };
  await events.messageSent(chat, { _id: "message" }, service);
  assert.deepEqual(emitted.filter((row) => row.event === "receive_message").map((row) => row.room), ["conversation:chat"]);
  assert.deepEqual(emitted.filter((row) => row.event === "conversation_updated").map((row) => row.room), ["user:owner", "user:requester"]);
  assert.deepEqual(emitted.filter((row) => row.event === "unread_count_updated").map((row) => row.payload.unreadCount), [1, 0]);
  emitted.length = 0;
  await events.messageRead(chat, "owner", { lastReadMessageId: "message", readAt: "now" }, service);
  assert.deepEqual(emitted.find((row) => row.event === "message_read").payload, { conversationId: "chat", lastReadMessageId: "message", readerId: "owner", readAt: "now" });
});
