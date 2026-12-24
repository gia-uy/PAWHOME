import app from "./app.js";
import { connectDatabase } from "./config/database.js";
import { createServer } from "node:http";
import { conversationService, chatEvents } from "./app.js";
import { attachChatSocket } from "./socket/chat.socket.js";

const PORT = process.env.PORT || 5000;

try {
  await connectDatabase();
  const server = createServer(app);
  attachChatSocket(server, conversationService, chatEvents);
  server.listen(PORT, () => {
    console.log(`PawHome Backend running on port ${PORT}`);
  });
} catch {
  console.error("Không thể khởi động Backend. Kiểm tra cấu hình và kết nối MongoDB.");
  process.exitCode = 1;
}
