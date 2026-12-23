import express from "express";
import { success } from "./utils/response.js";
import { AppError } from "./utils/appError.js";
import { errorHandler, notFound } from "./middleware/error.middleware.js";
import { requireAuth } from "./middleware/auth.middleware.js";

import { uploadCors } from "./middleware/upload-cors.middleware.js";
import { createCommentRouter } from "./routes/comment.routes.js";
import { createSavedPostRouter } from "./routes/saved-post.routes.js";

import authRoutes from "./routes/auth.routes.js";
import userRoutes from "./routes/user.routes.js";
import { createUploadRouter } from "./routes/upload.routes.js";
import { createPostRouter } from "./routes/post.routes.js";

import {
  configureUploadService,
} from "./services/upload.service.js";

import {
  createPostMutationService,
  setPostVisibility,
  deletePostByAdmin,
} from "./services/post.service.js";

import { revalidatePosts } from "./services/post-revalidation.service.js";
import { getPostSummary } from "./services/post-summary.service.js";

import {
  bindConversationService,
  createConversationService,
} from "./services/conversation.service.js";

import { createConversationRouter } from "./routes/conversation.routes.js";
import { createChatEvents } from "./services/chat-events.service.js";
import { createReportService } from "./services/report.service.js";
import { createReportRouter } from "./routes/report.routes.js";
import { createAdminReportService } from "./services/admin-report.service.js";
import { createAdminReportRouter } from "./routes/admin-report.routes.js";
import adminUserRoutes from "./routes/admin-user.routes.js";

// TV1-12: Router quản lý bài đăng và bình luận
import { createAdminPostRouter } from "./routes/admin-post.routes.js";
import { createAdminCommentRouter } from "./routes/admin-comment.routes.js";

const app = express();

export const chatEvents = createChatEvents();

export const conversationService = createConversationService({
  getPostSummary,
  events: chatEvents,
});

bindConversationService(conversationService);

const uploadService = configureUploadService({
  AppError,
  canAccessChatImage: (input) =>
    conversationService.canAccessChatImage(input),
});

conversationService.setUploadService(uploadService);

const reportService = createReportService({
  getPostSummary,
});

const adminReportService = createAdminReportService({
  getPostSummary,
  setPostVisibility,
  deletePostByAdmin,
  revalidatePosts,
});

const postMutationService = createPostMutationService({
  AppError,
  uploadService,
});

app.use(express.json());
app.use("/api/uploads", uploadCors);

app.get("/api/health", (req, res) => {
  success(
    res,
    { status: "ok" },
    "PawHome API is running"
  );
});

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);

app.use(
  "/api/conversations",
  createConversationRouter(conversationService)
);

app.use(
  "/api/reports",
  createReportRouter(reportService)
);

app.use(
  "/api/admin/reports",
  createAdminReportRouter(adminReportService)
);

app.use("/api/admin/users", adminUserRoutes);

// TV1-12: Đăng ký API quản lý bài đăng
app.use(
  "/api/admin/posts",
  createAdminPostRouter()
);

// TV1-12: Đăng ký API quản lý bình luận
app.use(
  "/api/admin/comments",
  createAdminCommentRouter()
);

app.use(
  "/api/uploads",
  createUploadRouter({
    requireAuth,
    AppError,
    success,
    uploadService,
  })
);

app.use(
  "/api/posts",
  createPostRouter({
    requireAuth,
    mutationDependencies: postMutationService,
  })
);

app.use(
  "/api",
  createCommentRouter({
    requireAuth,
    AppError,
    success,
  })
);

app.use(
  "/api/saved-posts",
  createSavedPostRouter({
    requireAuth,
    AppError,
    success,
  })
);

app.use(notFound);
app.use(errorHandler);

export default app;