const userRoom = (id) => `user:${id}`;
const conversationRoom = (id) => `conversation:${id}`;

export function createChatEvents() {
  let io = null;
  return {
    attach(server) { io = server; },
    async messageSent(chat, message, service) {
      if (!io) return;
      io.to(conversationRoom(String(chat._id))).emit("receive_message", message);
      for (const id of [String(chat.ownerId), String(chat.requesterId)]) {
        const [summary, count] = await Promise.all([service.detail(String(chat._id), id), service.unreadCount(id)]);
        io.to(userRoom(id)).emit("conversation_updated", summary);
        io.to(userRoom(id)).emit("unread_count_updated", { unreadCount: count });
      }
    },
    async messageRead(chat, readerId, result, service) {
      if (!io) return;
      io.to(conversationRoom(String(chat._id))).emit("message_read", { conversationId: String(chat._id), lastReadMessageId: result.lastReadMessageId, readerId, readAt: result.readAt });
      for (const id of [String(chat.ownerId), String(chat.requesterId)]) {
        const [summary, count] = await Promise.all([service.detail(String(chat._id), id), service.unreadCount(id)]);
        io.to(userRoom(id)).emit("conversation_updated", summary);
        io.to(userRoom(id)).emit("unread_count_updated", { unreadCount: count });
      }
    },
  };
}

export { userRoom, conversationRoom };
