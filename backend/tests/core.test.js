import assert from "node:assert/strict";
import test from "node:test";
import { success } from "../src/utils/response.js";
import { AppError } from "../src/utils/appError.js";
import { errorHandler, notFound } from "../src/middleware/error.middleware.js";

function response() {
  return {
    headersSent: false,
    status(code) { this.code = code; return this; },
    json(body) { this.body = body; return this; },
  };
}

test("success returns the contract envelope and requested status", () => {
  const res = response();
  success(res, { id: "example" }, "Đã tạo", 201);
  assert.equal(res.code, 201);
  assert.deepEqual(res.body, { success: true, data: { id: "example" }, message: "Đã tạo" });
});

test("AppError keeps business status, code and field errors", () => {
  const res = response();
  errorHandler(new AppError(400, "VALIDATION_ERROR", "Dữ liệu không hợp lệ", [{ field: "email", message: "Email không hợp lệ" }]), {}, res, () => {});
  assert.equal(res.code, 400);
  assert.deepEqual(res.body, {
    success: false, data: null, message: "Dữ liệu không hợp lệ", code: "VALIDATION_ERROR",
    errors: [{ field: "email", message: "Email không hợp lệ" }],
  });
});

test("unknown route is a 404 contract error", () => {
  let error;
  notFound({}, {}, (value) => { error = value; });
  const res = response();
  errorHandler(error, {}, res, () => {});
  assert.equal(res.code, 404);
  assert.equal(res.body.code, "NOT_FOUND");
});

test("invalid JSON returns 400 without echoing request content", () => {
  const error = new SyntaxError("private request content");
  error.status = 400;
  error.body = "private request content";
  const res = response();
  errorHandler(error, {}, res, () => {});
  assert.equal(res.code, 400);
  assert.equal(res.body.code, "VALIDATION_ERROR");
  assert.equal(JSON.stringify(res.body).includes("private request content"), false);
});
