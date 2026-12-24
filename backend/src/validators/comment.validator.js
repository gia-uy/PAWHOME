
/**
 * PawHome - Comment request validators
 * Contract v1.4, TV1-08 (Uy).
 * Pure validation: no authentication or database access.
 */

const OBJECT_ID = /^[0-9a-fA-F]{24}$/;

const CREATE_FIELDS = [
  "content",
  "parentId",
  "replyToUserId",
];

const UPDATE_FIELDS = ["content"];
const QUERY_FIELDS = ["page", "limit"];

const isObject = (value) =>
  value !== null &&
  typeof value === "object" &&
  !Array.isArray(value) &&
  [Object.prototype, null].includes(Object.getPrototypeOf(value));

const result = (data, errors) => ({
  valid: errors.length === 0,
  data: errors.length === 0 ? data : null,
  errors,
});

function rejectUnknown(input, allowed, errors) {
  for (const key of Object.keys(input)) {
    if (!allowed.includes(key)) {
      errors.push({
        field: key,
        message: "Trường này không được phép.",
      });
    }
  }
}

function validateObject(input, field) {
  if (isObject(input)) {
    return null;
  }

  return result(null, [
    {
      field,
      message: "Dữ liệu không hợp lệ.",
    },
  ]);
}

function readObjectId(value, field, errors, optional = false) {
  if (optional && value == null) {
    return null;
  }

  if (typeof value !== "string" || !OBJECT_ID.test(value)) {
    errors.push({
      field,
      message: "ID không hợp lệ.",
    });

    return null;
  }

  return value.toLowerCase();
}

function readContent(value, errors) {
  if (value == null) {
    errors.push({
      field: "content",
      message: "Nội dung bình luận là bắt buộc.",
    });

    return null;
  }

  if (typeof value !== "string") {
    errors.push({
      field: "content",
      message: "Nội dung phải là chuỗi ký tự.",
    });

    return null;
  }

  const content = value.trim();

  if (content.length < 1 || content.length > 500) {
    errors.push({
      field: "content",
      message: "Nội dung phải từ 1 đến 500 ký tự.",
    });
  }

  return content;
}

function readPositiveInteger(
  value,
  field,
  defaultValue,
  max,
  errors,
) {
  if (value === undefined) {
    return defaultValue;
  }

  const number =
    typeof value === "number"
      ? value
      : typeof value === "string" && /^\d+$/.test(value)
        ? Number(value)
        : NaN;

  if (
    !Number.isSafeInteger(number) ||
    number < 1 ||
    number > max
  ) {
    errors.push({
      field,
      message: `Phải là số nguyên từ 1 đến ${max}.`,
    });

    return null;
  }

  return number;
}

// Validate post ID in /api/posts/:id/comments.
export function validateCommentPostId(id) {
  const errors = [];
  const postId = readObjectId(id, "postId", errors);

  return result({ postId }, errors);
}

// Validate comment ID in /api/comments/:id.
export function validateCommentId(id) {
  const errors = [];
  const commentId = readObjectId(id, "commentId", errors);

  return result({ commentId }, errors);
}

// Validate public comment/reply pagination.
export function validateCommentListQuery(input = {}) {
  const invalid = validateObject(input, "query");

  if (invalid) {
    return invalid;
  }

  const errors = [];

  rejectUnknown(input, QUERY_FIELDS, errors);

  const page = readPositiveInteger(
    input.page,
    "page",
    1,
    Number.MAX_SAFE_INTEGER,
    errors,
  );

  const limit = readPositiveInteger(
    input.limit,
    "limit",
    12,
    50,
    errors,
  );

  if (
    page !== null &&
    limit !== null &&
    !Number.isSafeInteger((page - 1) * limit)
  ) {
    errors.push({
      field: "page",
      message: "Số trang vượt quá phạm vi hỗ trợ.",
    });
  }

  return result({ page, limit }, errors);
}

// Validate creation of a root comment or reply.
export function validateCreateComment(input) {
  const invalid = validateObject(input, "body");

  if (invalid) {
    return invalid;
  }

  const errors = [];

  rejectUnknown(input, CREATE_FIELDS, errors);

  const content = readContent(input.content, errors);

  const parentId = readObjectId(
    input.parentId,
    "parentId",
    errors,
    true,
  );

  const replyToUserId = readObjectId(
    input.replyToUserId,
    "replyToUserId",
    errors,
    true,
  );

  if (input.parentId == null && input.replyToUserId != null) {
    errors.push({
      field: "replyToUserId",
      message: "Bình luận gốc không được có người nhận trả lời.",
    });
  }

  if (input.parentId != null && input.replyToUserId == null) {
    errors.push({
      field: "replyToUserId",
      message: "Phải xác định người được trả lời.",
    });
  }

  return result(
    {
      content,
      parentId,
      replyToUserId,
    },
    errors,
  );
}

// Only content may be edited.
export function validateUpdateComment(input) {
  const invalid = validateObject(input, "body");

  if (invalid) {
    return invalid;
  }

  const errors = [];

  rejectUnknown(input, UPDATE_FIELDS, errors);

  const content = readContent(input.content, errors);

  return result({ content }, errors);
}
// TV1-12: GET /api/admin/comments
export function validateAdminCommentListQuery(input = {}) {
  const invalid = validateObject(input, "query");

  if (invalid) {
    return invalid;
  }

  const errors = [];

  rejectUnknown(
    input,
    ["keyword", "postId", "authorId", "page", "limit"],
    errors
  );

  const pagination = validateCommentListQuery({
    page: input.page,
    limit: input.limit,
  });

  if (!pagination.valid) {
    errors.push(...pagination.errors);
  }

  const data = {};

  if (Object.hasOwn(input, "keyword")) {
    if (
      typeof input.keyword !== "string" ||
      input.keyword.trim().length > 100
    ) {
      errors.push({
        field: "keyword",
        message: "Từ khóa tối đa 100 ký tự.",
      });
    } else {
      data.keyword = input.keyword.trim();
    }
  }

  for (const field of ["postId", "authorId"]) {
    if (Object.hasOwn(input, field)) {
      data[field] = readObjectId(
        input[field],
        field,
        errors
      );
    }
  }

  return result({
    ...pagination.data,
    ...data,
  }, errors);
}