import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { createConversationRouter } from "../src/routes/conversation.routes.js";
import { errorHandler } from "../src/middleware/error.middleware.js";

test("conversation REST endpoints require authentication before invoking service", async () => {
  const app = express();
  app.use(express.json());
  const service = Object.fromEntries(["open", "list", "detail", "history", "send", "markRead", "unreadCount"].map((key) => [key, () => { throw new Error("service should not run"); }]));
  app.use("/api/conversations", createConversationRouter(service));
  app.use(errorHandler);
  const server = app.listen(0);
  try {
    const port = server.address().port;
    for (const [method, path] of [["POST", ""], ["GET", ""], ["GET", "/unread-count"], ["GET", "/507f1f77bcf86cd799439011"], ["GET", "/507f1f77bcf86cd799439011/messages"], ["POST", "/507f1f77bcf86cd799439011/messages"], ["PATCH", "/507f1f77bcf86cd799439011/read"]]) {
      const response = await fetch(`http://127.0.0.1:${port}/api/conversations${path}`, { method });
      const body = await response.json();
      assert.equal(response.status, 401, `${method} ${path}`);
      assert.equal(body.code, "UNAUTHORIZED");
    }
  } finally { await new Promise((resolve) => server.close(resolve)); }
});
