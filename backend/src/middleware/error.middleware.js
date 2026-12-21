import { AppError } from "../utils/appError.js";

export function notFound(req, res, next) {
  next(new AppError(404, "NOT_FOUND", "Không tìm thấy đường dẫn yêu cầu."));
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  if (error instanceof AppError) {
    return res.status(error.status).json({
      success: false,
      data: null,
      message: error.message,
      code: error.code,
      errors: error.errors,
    });
  }

  if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
    return res.status(400).json({
      success: false,
      data: null,
      message: "JSON không hợp lệ.",
      code: "VALIDATION_ERROR",
      errors: [],
    });
  }

  console.error("Unhandled API error.");
  return res.status(500).json({
    success: false,
    data: null,
    message: "Đã xảy ra lỗi hệ thống.",
    code: "INTERNAL_ERROR",
    errors: [],
  });
}
