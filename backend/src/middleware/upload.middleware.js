import multer from "multer";

import {
  MAX_IMAGE_SIZE,
  ALLOWED_IMAGE_MIME_TYPES,
} from "../validators/upload.validator.js";

export function createUploadImageMiddleware({
  AppError,
}) {
  // Su dung AppError chung theo hop dong.
  if (typeof AppError !== "function") {
    throw new TypeError("AppError is required");
  }

  function validationError(field, message) {
    return new AppError(
      400,
      "VALIDATION_ERROR",
      "Dữ liệu upload không hợp lệ.",
      [{ field, message }]
    );
  }

  function fileTooLarge() {
    return new AppError(
      413,
      "FILE_TOO_LARGE",
      "Dung lượng ảnh không được vượt quá 5 MB."
    );
  }

  const upload = multer({
    storage: multer.memoryStorage(),

    limits: {
      fileSize: MAX_IMAGE_SIZE + 1,
      files: 1,
      fields: 1,
      parts: 3,
      fieldNameSize: 64,
      fieldSize: 128,
    },

    fileFilter(req, file, callback) {
      if (
        !ALLOWED_IMAGE_MIME_TYPES.includes(
          file.mimetype
        )
      ) {
        return callback(
          validationError(
            "image",
            "Chỉ hỗ trợ ảnh JPG, JPEG, PNG và WebP."
          )
        );
      }

      return callback(null, true);
    },
  }).single("image");

  return function uploadImageMiddleware(
    req,
    res,
    next
  ) {
    // Chi chap nhan multipart/form-data.
    if (!req.is("multipart/form-data")) {
      return next(
        validationError(
          "image",
          "Yêu cầu phải sử dụng multipart/form-data."
        )
      );
    }

    return upload(req, res, (error) => {
      if (!error) {
        // Kiem tra lai dung luong thuc te.
        if (
          req.file &&
          req.file.buffer.length > MAX_IMAGE_SIZE
        ) {
          return next(fileTooLarge());
        }

        return next();
      }

      if (error instanceof multer.MulterError) {
        switch (error.code) {
          case "LIMIT_FILE_SIZE":
            return next(fileTooLarge());

          case "LIMIT_FILE_COUNT":
          case "LIMIT_UNEXPECTED_FILE":
            return next(
              validationError(
                "image",
                "Chỉ được tải lên một ảnh trong mỗi yêu cầu."
              )
            );

          default:
            return next(
              validationError(
                "body",
                "Dữ liệu multipart không hợp lệ."
              )
            );
        }
      }

      // Loi dinh dang multipart tu parser.
      if (
        /boundary not found|unexpected end of form|malformed part header/i
          .test(error.message ?? "")
      ) {
        return next(
          validationError(
            "body",
            "Dữ liệu multipart không hợp lệ."
          )
        );
      }

      // Chuyen loi toi error middleware chung.
      return next(error);
    });
  };
}