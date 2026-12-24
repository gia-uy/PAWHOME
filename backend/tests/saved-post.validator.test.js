import test from "node:test";
import assert from "node:assert/strict";

import {
  validateSavedPostId,
  validateSavedPostListQuery,
  validateSavedPostMutationBody,
} from "../src/validators/saved-post.validator.js";

const postId = "abcdefabcdefabcdefabcdef";

function expectInvalid(result, field) {
  assert.equal(result.valid, false);
  assert.equal(result.data, null);
  assert.ok(result.errors.some((error) => error.field === field));
}

test("accepts a valid post ID and normalizes uppercase ObjectIds", () => {
  for (const id of [postId, postId.toUpperCase()]) {
    assert.deepEqual(validateSavedPostId(id), {
      valid: true,
      data: { postId },
      errors: [],
    });
  }
});

test("rejects missing and invalid post IDs", () => {
  for (const id of [
    undefined, null, "", "invalid", "g".repeat(24),
    "a".repeat(23), "a".repeat(25), 123, {}, [postId],
    ` ${postId}`,
  ]) {
    expectInvalid(validateSavedPostId(id), "postId");
  }
});

test("uses the contract pagination defaults", () => {
  assert.deepEqual(validateSavedPostListQuery(), {
    valid: true,
    data: { page: 1, limit: 12 },
    errors: [],
  });
});

test("accepts pagination numbers and digit strings", () => {
  for (const input of [
    { page: 2, limit: 50 },
    { page: "2", limit: "50" },
  ]) {
    assert.deepEqual(validateSavedPostListQuery(input), {
      valid: true,
      data: { page: 2, limit: 50 },
      errors: [],
    });
  }
});

test("accepts the minimum page and limit", () => {
  assert.equal(
    validateSavedPostListQuery({ page: 1, limit: 1 }).valid,
    true,
  );
});

test("rejects invalid pagination values", () => {
  for (const value of [
    null, 0, -1, 1.5, "", " ", "1.5", "1e2", "0", "-1",
    true, [], {}, Infinity, NaN,
  ]) {
    expectInvalid(validateSavedPostListQuery({ page: value }), "page");
    expectInvalid(validateSavedPostListQuery({ limit: value }), "limit");
  }
});

test("rejects limits greater than 50", () => {
  for (const limit of [51, "51", 100]) {
    expectInvalid(validateSavedPostListQuery({ limit }), "limit");
  }
});

test("rejects unsafe pages and pagination offset overflow", () => {
  expectInvalid(
    validateSavedPostListQuery({ page: "9007199254740992" }),
    "page",
  );

  expectInvalid(
    validateSavedPostListQuery({
      page: Number.MAX_SAFE_INTEGER,
      limit: 50,
    }),
    "page",
  );
});

test("rejects unknown filters and client-supplied userId", () => {
  for (const field of ["userId", "postId", "status", "sort", "isSaved"]) {
    expectInvalid(
      validateSavedPostListQuery({ [field]: "anything" }),
      field,
    );
  }
});

test("rejects non-object query input", () => {
  for (const input of [null, [], "query", 1, new Date()]) {
    expectInvalid(validateSavedPostListQuery(input), "query");
  }
});

test("accepts a missing or empty mutation body", () => {
  for (const input of [undefined, {}]) {
    assert.deepEqual(validateSavedPostMutationBody(input), {
      valid: true,
      data: {},
      errors: [],
    });
  }
});

test("rejects all client-supplied mutation fields", () => {
  for (const field of [
    "userId", "postId", "isSaved", "createdAt", "_id", "title",
  ]) {
    expectInvalid(
      validateSavedPostMutationBody({ [field]: "anything" }),
      field,
    );
  }
});

test("rejects malformed mutation bodies", () => {
  for (const input of [null, [], "body", 1, true, new Date()]) {
    expectInvalid(validateSavedPostMutationBody(input), "body");
  }
});
