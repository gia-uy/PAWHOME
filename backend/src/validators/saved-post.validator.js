/**
 * PawHome - SavedPost request validators
 * Contract v1.4, TV1-09 (Uy).
 * Pure validation: authorization and visibility checks are in the service.
 */

const OBJECT_ID = /^[0-9a-fA-F]{24}$/;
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

// GET/POST/DELETE /api/saved-posts/:postId
export function validateSavedPostId(id) {
  if (typeof id !== "string" || !OBJECT_ID.test(id)) {
    return result(null, [
      {
        field: "postId",
        message: "ID bài đăng không hợp lệ.",
      },
    ]);
  }

  return result({ postId: id.toLowerCase() }, []);
}

// GET /api/saved-posts: the user is always determined by auth.
export function validateSavedPostListQuery(input = {}) {
  const invalid = validateObject(input, "query");

  if (invalid) return invalid;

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

// No request body is required for POST/DELETE /api/saved-posts/:postId.
export function validateSavedPostMutationBody(input = {}) {
  const invalid = validateObject(input, "body");

  if (invalid) return invalid;

  const errors = [];
  rejectUnknown(input, [], errors);

  return result({}, errors);
}
