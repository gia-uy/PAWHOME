import test from "node:test";
import assert from "node:assert/strict";

import {
  validateUpdatePostStatus,
} from "../src/validators/post.validator.js";

function expectInvalid(result, field) {
  assert.equal(result.valid, false);
  assert.equal(result.data, null);

  assert.ok(
    result.errors.some(
      (error) => error.field === field
    )
  );
}

test("Chap nhan trang thai active", () => {
  assert.deepEqual(
    validateUpdatePostStatus({
      status: "active",
    }),
    {
      valid: true,
      data: { status: "active" },
      errors: [],
    }
  );
});

test("Chap nhan trang thai completed", () => {
  assert.deepEqual(
    validateUpdatePostStatus({
      status: "completed",
    }),
    {
      valid: true,
      data: { status: "completed" },
      errors: [],
    }
  );
});

test("Tu choi khi thieu status", () => {
  expectInvalid(
    validateUpdatePostStatus({}),
    "status"
  );
});

test("Tu choi trang thai khong hop le", () => {
  for (const status of [
    "pending",
    "deleted",
    "hidden",
    "all",
    "ACTIVE",
    " completed ",
    "",
  ]) {
    expectInvalid(
      validateUpdatePostStatus({ status }),
      "status"
    );
  }
});

test("Tu choi status sai kieu du lieu", () => {
  for (const status of [
    null,
    undefined,
    1,
    true,
    [],
    {},
  ]) {
    expectInvalid(
      validateUpdatePostStatus({ status }),
      "status"
    );
  }
});

test("Tu choi truong khong duoc phep", () => {
  for (const field of [
    "authorId",
    "isHidden",
    "deletedAt",
    "type",
    "title",
  ]) {
    expectInvalid(
      validateUpdatePostStatus({
        status: "completed",
        [field]: "test",
      }),
      field
    );
  }
});

test("Tu choi body khong phai JSON object", () => {
  for (const body of [
    null,
    undefined,
    [],
    "completed",
    1,
    true,
  ]) {
    expectInvalid(
      validateUpdatePostStatus(body),
      "body"
    );
  }
});