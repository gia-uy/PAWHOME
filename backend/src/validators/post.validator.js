/**
 * PawHome - Post request validators (contract v1.4, TV1-03).
 * Pure request validation: no Express middleware, authentication or DB writes.
 * Return { valid, data, errors }; controllers can use the shared error helper.
 */
import { readFileSync } from "node:fs";
import {
  POST_TYPES,
  POST_SPECIES,
  POST_GENDERS,
  POST_COLORS,
  POST_STATUSES,
} from "../models/Post.js";

const locations = JSON.parse(
  readFileSync(new URL("../../../shared/locations.json", import.meta.url), "utf8")
    .replace(/^\uFEFF/, ""),
);
const wardsByCity = new Map(
  locations.provinces.map(({ code, wards }) => [
    code,
    new Set(wards.map(({ code: wardCode }) => wardCode)),
  ]),
);

const OBJECT_ID = /^[0-9a-fA-F]{24}$/;
const EDITABLE_FIELDS = [
  "title", "petName", "species", "customSpecies", "breed", "gender",
  "ageMonths", "colors", "characteristics", "description", "city", "area",
  "eventDate", "healthCondition", "adoptionCondition", "imageIds",
];
const CREATE_FIELDS = ["type", ...EDITABLE_FIELDS];
const QUERY_FIELDS = [
  "keyword", "type", "species", "city", "area", "status", "sort", "page", "limit",
];

const has = (obj, key) => Object.hasOwn(obj, key);
const isObject = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value) &&
  [Object.prototype, null].includes(Object.getPrototypeOf(value));

const result = (data, errors) => ({
  valid: errors.length === 0,
  data: errors.length === 0 ? data : null,
  errors,
});

function rejectUnknown(input, allowed, errors) {
  for (const key of Object.keys(input)) {
    if (!allowed.includes(key)) {
      errors.push({ field: key, message: "Trường này không được phép." });
    }
  }
}

function readText(input, field, errors, { required = false, min = 1, max }) {
  const value = input[field];
  if (value == null || (typeof value === "string" && value.trim() === "")) {
    if (required) errors.push({ field, message: "Trường này là bắt buộc." });
    return null;
  }
  if (typeof value !== "string") {
    errors.push({ field, message: "Phải là chuỗi ký tự." });
    return null;
  }
  const text = value.trim();
  if (text.length < min || text.length > max) {
    errors.push({ field, message: `Độ dài phải từ ${min} đến ${max} ký tự.` });
  }
  return text;
}

function readEnum(input, field, choices, errors) {
  const value = input[field];
  if (!choices.includes(value)) {
    errors.push({ field, message: "Giá trị không hợp lệ." });
    return null;
  }
  return value;
}

function readCityArea(city, area, errors, required) {
  const hasCity = city !== undefined;
  const hasArea = area !== undefined;

  if (required || hasCity) {
    if (typeof city !== "string" || !/^\d{2}$/.test(city) || !wardsByCity.has(city)) {
      errors.push({ field: "city", message: "Mã tỉnh/thành không hợp lệ." });
    }
  }

  if (required || hasArea) {
    if (
      typeof area !== "string" ||
      !/^\d{5}$/.test(area) ||
      !wardsByCity.get(city)?.has(area)
    ) {
      errors.push({ field: "area", message: "Mã xã/phường/đặc khu phải thuộc city hợp lệ." });
    }
  }
}

function todayInVietnam() {
  return new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function readEventDate(value, type, errors) {
  if (type === "adoption") {
    if (value !== undefined && value !== null) {
      errors.push({ field: "eventDate", message: "Bài adoption không có eventDate." });
    }
    return null;
  }
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    errors.push({ field: "eventDate", message: "Bắt buộc dùng định dạng YYYY-MM-DD với lost/found." });
    return null;
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    errors.push({ field: "eventDate", message: "Ngày không tồn tại." });
  } else if (value > todayInVietnam()) {
    errors.push({ field: "eventDate", message: "Không được sau ngày hiện tại ở Việt Nam." });
  }
  // Keep the request's date-only format; service/model stores midnight UTC.
  return value;
}

function validateContent(input, errors) {
  const type = readEnum(input, "type", POST_TYPES, errors);
  const species = readEnum(input, "species", POST_SPECIES, errors);
  const lostOrFound = type === "lost" || type === "found";

  const title = readText(input, "title", errors, { required: true, min: 5, max: 100 });
  const description = readText(input, "description", errors, { required: true, min: 10, max: 2000 });
  const petName = readText(input, "petName", errors, { max: 80 });
  const breed = readText(input, "breed", errors, { max: 80 });
  const customSpecies = readText(input, "customSpecies", errors, {
    required: species === "other", min: 2, max: 80,
  });
  if (species !== "other" && customSpecies !== null) {
    errors.push({ field: "customSpecies", message: "Phải là null khi species khác other." });
  }

  // Default unknown follows the schema; explicit null/invalid enum is rejected.
  const gender = readEnum(
    { gender: input.gender === undefined ? "unknown" : input.gender },
    "gender", POST_GENDERS, errors,
  );
  const ageMonths = input.ageMonths === undefined ? null : input.ageMonths;
  if (ageMonths !== null && (!Number.isInteger(ageMonths) || ageMonths < 0)) {
    errors.push({ field: "ageMonths", message: "Phải là số nguyên không âm hoặc null." });
  }

  const colors = input.colors;
  if (
    !Array.isArray(colors) || colors.length < 1 || colors.length > 8 ||
    colors.some((value) => !POST_COLORS.includes(value)) ||
    new Set(colors).size !== colors.length
  ) {
    errors.push({ field: "colors", message: "Phải có 1–8 mã màu hợp lệ, không trùng nhau." });
  }

  const characteristics = readText(input, "characteristics", errors, {
    required: lostOrFound, max: 500,
  });
  const healthCondition = readText(input, "healthCondition", errors, {
    required: type === "adoption", max: 500,
  });
  const adoptionCondition = readText(input, "adoptionCondition", errors, { max: 500 });
  if (type !== "adoption" && adoptionCondition !== null) {
    errors.push({ field: "adoptionCondition", message: "Chỉ áp dụng với bài adoption." });
  }

  readCityArea(input.city, input.area, errors, true);
  const eventDate = readEventDate(input.eventDate, type, errors);

  const imageIds = input.imageIds;
  if (
    !Array.isArray(imageIds) || imageIds.length < 1 || imageIds.length > 5 ||
    imageIds.some((id) => typeof id !== "string" || !OBJECT_ID.test(id)) ||
    new Set(imageIds.map((id) => typeof id === "string" ? id.toLowerCase() : id)).size !== imageIds.length
  ) {
    errors.push({ field: "imageIds", message: "Phải có 1–5 ObjectId (24 hex) khác nhau." });
  }

  return {
    type, title, petName, species, customSpecies, breed, gender, ageMonths,
    colors: Array.isArray(colors) ? [...colors] : colors,
    characteristics, description,
    city: input.city, area: input.area, eventDate, healthCondition, adoptionCondition,
    imageIds: Array.isArray(imageIds) ? imageIds.map((id) =>
      typeof id === "string" ? id.toLowerCase() : id) : imageIds,
  };
}

export function validateCreatePost(body) {
  if (!isObject(body)) {
    return result(null, [{ field: "body", message: "Body phải là JSON object." }]);
  }
  const errors = [];
  rejectUnknown(body, CREATE_FIELDS, errors);
  const data = validateContent(body, errors);
  return result(data, errors);
}

/**
 * Validate against the full resulting post, but return only explicitly patched
 * fields. existingPost must be the already-loaded Post model/record, not req.body.
 * Ownership, deleted state, upload ownership/purpose/status remain service checks.
 */
export function validateUpdatePost(body, existingPost) {
  if (!isObject(body)) {
    return result(null, [{ field: "body", message: "Body phải là JSON object." }]);
  }
  if (!existingPost || typeof existingPost !== "object") {
    throw new TypeError("Cần Post hiện tại để validate PATCH.");
  }

  const errors = [];
  rejectUnknown(body, EDITABLE_FIELDS, errors);
  const current = {};
  for (const field of CREATE_FIELDS) {
    const value = existingPost[field];
    if (field === "eventDate" && value instanceof Date && !Number.isNaN(value.getTime())) {
      current[field] = value.toISOString().slice(0, 10);
    } else if (field === "imageIds" && Array.isArray(value)) {
      current[field] = value.map((id) => id == null ? id : String(id));
    } else {
      current[field] = value;
    }
  }

  const merged = { ...current };
  for (const field of EDITABLE_FIELDS) {
    if (has(body, field)) merged[field] = body[field];
  }

  const normalized = validateContent(merged, errors);
  const data = {};
  for (const field of EDITABLE_FIELDS) {
    if (has(body, field)) data[field] = normalized[field];
  }
  return result(data, errors);
}

export function validatePostListQuery(query = {}) {
  if (!isObject(query)) {
    return result(null, [{ field: "query", message: "Query không hợp lệ." }]);
  }

  const errors = [];
  rejectUnknown(query, QUERY_FIELDS, errors);

  const data = {
    status: "active",
    sort: "newest",
    page: 1,
    limit: 12,
  };

  if (has(query, "keyword")) {
    if (typeof query.keyword !== "string" || query.keyword.trim().length > 100) {
      errors.push({ field: "keyword", message: "Từ khóa tối đa 100 ký tự." });
    } else {
      data.keyword = query.keyword.trim();
    }
  }

  for (const [field, options] of [
    ["type", POST_TYPES],
    ["species", POST_SPECIES],
    ["status", [...POST_STATUSES, "all"]],
    ["sort", ["newest", "oldest"]],
  ]) {
    if (has(query, field)) data[field] = readEnum(query, field, options, errors);
  }

  readCityArea(query.city, query.area, errors, false);
  if (has(query, "city")) data.city = query.city;
  if (has(query, "area")) data.area = query.area;

  for (const field of ["page", "limit"]) {
    if (!has(query, field)) continue;
    const raw = query[field];
    const value = typeof raw === "string" && /^\d+$/.test(raw) ? Number(raw) : raw;
    if (!Number.isSafeInteger(value) || value < 1 || (field === "limit" && value > 50)) {
      errors.push({ field, message: field === "limit" ? "limit phải từ 1 đến 50." : "page phải là số nguyên >= 1." });
    } else {
      data[field] = value;
    }
  }

  return result(data, errors);
}
export function validateOwnerPostListQuery(query = {}) {
    if (!isObject(query)) {
        return result(null, [
            {
                field: "query",
                message: "Query không hợp lệ.",
            },
        ]);
    }

    const errors = [];

    rejectUnknown(
        query,
        ["status", "page", "limit"],
        errors
    );

    if (errors.length > 0) {
        return result(null, errors);
    }

    const validation = validatePostListQuery({
        ...query,
        status: has(query, "status")
            ? query.status
            : "all",
    });

    if (!validation.valid) {
        return validation;
    }

    const { status, page, limit } = validation.data;

    return result(
        { status, page, limit },
        []
    );
}

// PATCH /api/posts/:id/status
export function validateUpdatePostStatus(body) {
  if (!isObject(body)) {
    return result(null, [
      {
        field: "body",
        message: "Body phải là JSON object.",
      },
    ]);
  }

  const errors = [];

  rejectUnknown(body, ["status"], errors);

  const status = readEnum(
    body,
    "status",
    POST_STATUSES,
    errors
  );

  return result({ status }, errors);
}
// TV1-12: GET /api/admin/posts
export function validateAdminPostListQuery(query = {}) {
  if (!isObject(query)) {
    return result(null, [{
      field: "query",
      message: "Query không hợp lệ.",
    }]);
  }

  const errors = [];

  rejectUnknown(
    query,
    ["keyword", "type", "status", "visibility", "page", "limit"],
    errors
  );

  if (errors.length > 0) {
    return result(null, errors);
  }

  const visibility = has(query, "visibility")
    ? readEnum(
        query,
        "visibility",
        ["all", "visible", "hidden"],
        errors
      )
    : "all";

  // Tái sử dụng validator Posts hiện có.
  const postQuery = { ...query };
  delete postQuery.visibility;

  const validation = validatePostListQuery({
    ...postQuery,
    status: has(query, "status") ? query.status : "all",
  });

  if (!validation.valid) {
    errors.push(...validation.errors);
  }

  if (errors.length > 0) {
    return result(null, errors);
  }

  const data = validation.data;

  if (!Number.isSafeInteger((data.page - 1) * data.limit)) {
    return result(null, [{
      field: "page",
      message: "Số trang không hợp lệ.",
    }]);
  }

  return result({
    ...data,
    visibility,
  }, []);
}

// TV1-12: PATCH /api/admin/posts/:id/visibility
export function validateAdminPostVisibility(body) {
  if (!isObject(body)) {
    return result(null, [{
      field: "body",
      message: "Body phải là JSON object.",
    }]);
  }

  const errors = [];
  rejectUnknown(body, ["isHidden"], errors);

  if (typeof body.isHidden !== "boolean") {
    errors.push({
      field: "isHidden",
      message: "isHidden phải là boolean.",
    });
  }

  return result({
    isHidden: body.isHidden,
  }, errors);
}