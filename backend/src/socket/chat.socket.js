import { Server } from "socket.io";
import { authenticateAccessToken } from "../middleware/auth.middleware.js";
import { AppError } from "../utils/appError.js";
import { userRoom, conversationRoom } from "../services/chat-events.service.js";

const failed = (error) => ({ success: false, data: null, message: error instanceof AppError ? error.message : "Không thể tham gia cuộc trò chuyện.", code: error instanceof AppError ? error.code : "INTERNAL_ERROR", errors: error instanceof AppError ? error.errors : [] });

export function attachChatSocket(httpServer, conversationService, events) {
  const io = new Server(httpServer, { cors: { origin: process.env.FRONTEND_URL, methods: ["GET", "POST"], credentials: false } });
  events.attach(io);
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      const user = await authenticateAccessToken(typeof token === "string" ? `Bearer ${token}` : null);
      if (!Number.isFinite(user.expiresAt)) throw new AppError(401, "INVALID_TOKEN", "Phiên truy cập không hợp lệ.");
      socket.data.user = user;
      next();
    } catch (error) { const issue = new Error("Không thể xác thực kết nối."); issue.data = failed(error); next(issue); }
  });
  io.on("connection", (socket) => {
    const user = socket.data.user;
    socket.join(userRoom(user.id));
    const timeout = setTimeout(() => socket.disconnect(true), Math.max(0, user.expiresAt - Date.now()));
    const sessionCheck = setInterval(() => {
      void authenticateAccessToken(`Bearer ${socket.handshake.auth.token}`).catch(() => socket.disconnect(true));
    }, 30_000);
    socket.on("join_conversation", async (payload, ack) => {
      try {
        await authenticateAccessToken(`Bearer ${socket.handshake.auth.token}`);
        const chat = await conversationService.member(payload?.conversationId, user.id);
        socket.join(conversationRoom(String(chat._id)));
        ack?.({ success: true, data: { conversationId: String(chat._id) }, message: "Thành công" });
      } catch (error) { ack?.(failed(error)); }
    });
    socket.on("leave_conversation", async (payload, ack) => {
      try {
        const chat = await conversationService.member(payload?.conversationId, user.id);
        socket.leave(conversationRoom(String(chat._id)));
        ack?.({ success: true, data: { conversationId: String(chat._id) }, message: "Thành công" });
      } catch (error) { ack?.(failed(error)); }
    });
    socket.on("disconnect", () => { clearTimeout(timeout); clearInterval(sessionCheck); });
  });
  return io;
}
