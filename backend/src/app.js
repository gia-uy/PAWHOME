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

import { configureUploadService } from "./services/upload.service.js";
import { createPostMutationService } from "./services/post.service.js";

const app = express();

const uploadService = configureUploadService({
  AppError,
});

const postMutationService = createPostMutationService({
  AppError,
  uploadService,
});

app.use(express.json());
app.use("/api/uploads", uploadCors);

app.get("/api/health", (req, res) => {
  success(res, { status: "ok" }, "PawHome API is running");
});

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);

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
