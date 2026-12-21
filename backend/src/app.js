import express from "express";
import { success } from "./utils/response.js";
import { AppError } from "./utils/appError.js";
import { errorHandler, notFound } from "./middleware/error.middleware.js";
import { requireAuth } from "./middleware/auth.middleware.js";
import authRoutes from "./routes/auth.routes.js";
import userRoutes from "./routes/user.routes.js";
import { createUploadRouter } from "./routes/upload.routes.js";
import { configureUploadService } from "./services/upload.service.js";

const app = express();

const uploadService = configureUploadService({
  AppError,
});

app.use(express.json());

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

app.use(notFound);
app.use(errorHandler);

export default app;