export const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

export const UPLOAD_PURPOSES = [
  "post",
  "avatar",
  "chat",
];

export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

// Nhận diện định dạng thông qua chữ ký binary của file.
export function detectImageFormat(buffer) {
  if (!Buffer.isBuffer(buffer)) {
    return null;
  }

  // JPEG
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return "jpg";
  }

  // PNG
  const pngSignature = Buffer.from([
    0x89, 0x50, 0x4e, 0x47,
    0x0d, 0x0a, 0x1a, 0x0a,
  ]);

  if (
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(pngSignature)
  ) {
    return "png";
  }

  // WebP
  if (
    buffer.length >= 16 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP" &&
    ["VP8 ", "VP8L", "VP8X"].includes(
      buffer.toString("ascii", 12, 16)
    )
  ) {
    return "webp";
  }

  return null;
}

function failure(errors, status = 400, code = "VALIDATION_ERROR") {
  return {
    valid: false,
    data: null,
    errors,
    status,
    code,
  };
}

export function validateUploadImage({ body, file } = {}) {
  const errors = [];

  // 1. Kiểm tra dữ liệu multipart.
  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body)
  ) {
    return failure([
      {
        field: "body",
        message: "Dữ liệu upload không hợp lệ.",
      },
    ]);
  }

  // Không cho client truyền thêm trường ngoài purpose.
  for (const key of Object.keys(body)) {
    if (key !== "purpose") {
      errors.push({
        field: key,
        message: "Trường này không được phép.",
      });
    }
  }

  // 2. Kiểm tra mục đích upload.
  const { purpose } = body;

  if (!UPLOAD_PURPOSES.includes(purpose)) {
    errors.push({
      field: "purpose",
      message: "Mục đích upload không hợp lệ.",
    });
  }

  // 3. Kiểm tra file.
  if (
    !file ||
    !Buffer.isBuffer(file.buffer) ||
    file.buffer.length === 0
  ) {
    errors.push({
      field: "image",
      message: "Vui lòng chọn ảnh hợp lệ.",
    });

    return failure(errors);
  }

  const size = file.buffer.length;

  // 4. Kiểm tra dung lượng thực tế.
  if (size > MAX_IMAGE_SIZE) {
    return failure(
      [
        {
          field: "image",
          message: "Dung lượng ảnh không được vượt quá 5 MB.",
        },
      ],
      413,
      "FILE_TOO_LARGE"
    );
  }

  // 5. Kiểm tra MIME type.
  if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.mimetype)) {
    errors.push({
      field: "image",
      message: "Chỉ hỗ trợ ảnh JPG, JPEG, PNG và WebP.",
    });
  }

  // 6. Nhận diện định dạng từ nội dung file.
  const format = detectImageFormat(file.buffer);

  const expectedMimeTypes = {
    jpg: "image/jpeg",
    png: "image/png",
    webp: "image/webp",
  };

  if (!format) {
    errors.push({
      field: "image",
      message: "Nội dung file không phải định dạng ảnh được hỗ trợ.",
    });
  } else if (expectedMimeTypes[format] !== file.mimetype) {
    errors.push({
      field: "image",
      message: "Nội dung ảnh không khớp với MIME type.",
    });
  }

  if (errors.length > 0) {
    return failure(errors);
  }

  // 7. Trả về dữ liệu đã được kiểm tra.
  return {
    valid: true,
    data: {
      purpose,
      format,
      size,
      buffer: file.buffer,
    },
    errors: [],
  };
}