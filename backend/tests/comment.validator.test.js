
import test from "node:test";
import assert from "node:assert/strict";

import {
  validateCommentPostId,
  validateCommentId,
  validateCommentListQuery,
  validateCreateComment,
  validateUpdateComment,
} from "../src/validators/comment.validator.js";

const postId = "507f1f77bcf86cd799439011";
const rootId = "507f1f77bcf86cd799439012";
const userId = "507f1f77bcf86cd799439013";

function assertInvalid(result, field) {
  assert.equal(result.valid, false);
  assert.equal(result.data, null);

  assert.ok(
    result.errors.some((error) => error.field === field),
    `Expected validation error for ${field}`,
  );
}

test("validates and trims a root comment", () => {
  const result = validateCreateComment({
    content: "  Mong bé sớm về nhà!  ",
  });

  assert.deepEqual(result, {
    valid: true,
    data: {
      content: "Mong bé sớm về nhà!",
      parentId: null,
      replyToUserId: null,
    },
    errors: [],
  });
});

test("validates a reply and normalizes ObjectIds", () => {
  const result = validateCreateComment({
    content: "Cảm ơn bạn!",
    parentId: rootId.toUpperCase(),
    replyToUserId: userId.toUpperCase(),
  });

  assert.equal(result.valid, true);
  assert.equal(result.data.parentId, rootId);
  assert.equal(result.data.replyToUserId, userId);
});

test("accepts content boundaries of 1 and 500 characters", () => {
  for (const length of [1, 500]) {
    const result = validateCreateComment({
      content: "A".repeat(length),
    });

    assert.equal(result.valid, true);
  }
});

test("rejects invalid comment content", () => {
  for (const content of [
    undefined,
    null,
    "",
    "   ",
    123,
    [],
    {},
    "A".repeat(501),
  ]) {
    assertInvalid(
      validateCreateComment({ content }),
      "content",
    );
  }
});

test("rejects invalid request bodies", () => {
  for (const body of [undefined, null, [], "text", 123]) {
    assertInvalid(
      validateCreateComment(body),
      "body",
    );
  }
});

test("rejects client-supplied system fields", () => {
  for (const field of [
    "authorId",
    "postId",
    "deletedAt",
    "isDeleted",
    "replyCount",
    "createdAt",
  ]) {
    assertInvalid(
      validateCreateComment({
        content: "Bình luận",
        [field]: "invalid",
      }),
      field,
    );
  }
});

test("rejects replyToUserId on a root comment", () => {
  assertInvalid(
    validateCreateComment({
      content: "Bình luận",
      replyToUserId: userId,
    }),
    "replyToUserId",
  );
});

test("rejects a reply without replyToUserId", () => {
  assertInvalid(
    validateCreateComment({
      content: "Trả lời",
      parentId: rootId,
    }),
    "replyToUserId",
  );
});

test("rejects invalid reply ObjectIds", () => {
  assertInvalid(
    validateCreateComment({
      content: "Trả lời",
      parentId: "invalid-id",
      replyToUserId: userId,
    }),
    "parentId",
  );

  assertInvalid(
    validateCreateComment({
      content: "Trả lời",
      parentId: rootId,
      replyToUserId: "invalid-id",
    }),
    "replyToUserId",
  );
});

test("accepts editing comment content", () => {
  const result = validateUpdateComment({
    content: "  Nội dung mới  ",
  });

  assert.deepEqual(result, {
    valid: true,
    data: { content: "Nội dung mới" },
    errors: [],
  });
});

test("rejects editing immutable comment fields", () => {
  for (const field of [
    "postId",
    "authorId",
    "parentId",
    "replyToUserId",
    "deletedAt",
  ]) {
    assertInvalid(
      validateUpdateComment({
        content: "Nội dung mới",
        [field]: rootId,
      }),
      field,
    );
  }
});

test("rejects invalid update content and body", () => {
  assertInvalid(validateUpdateComment({}), "content");

  assertInvalid(
    validateUpdateComment({ content: "" }),
    "content",
  );

  assertInvalid(validateUpdateComment(null), "body");
});

test("validates route ObjectIds", () => {
  assert.deepEqual(
    validateCommentPostId(postId).data,
    { postId },
  );

  assert.deepEqual(
    validateCommentId(rootId).data,
    { commentId: rootId },
  );

  assertInvalid(
    validateCommentPostId("invalid"),
    "postId",
  );

  assertInvalid(
    validateCommentId("invalid"),
    "commentId",
  );
});

test("uses default pagination", () => {
  assert.deepEqual(
    validateCommentListQuery({}).data,
    { page: 1, limit: 12 },
  );
});

test("accepts valid pagination values", () => {
  for (const input of [
    { page: "2", limit: "50" },
    { page: 2, limit: 50 },
  ]) {
    const result = validateCommentListQuery(input);

    assert.equal(result.valid, true);
    assert.deepEqual(result.data, {
      page: 2,
      limit: 50,
    });
  }
});

test("rejects invalid pagination and unknown query fields", () => {
  for (const page of [0, -1, "abc", "1.5", [], null]) {
    assertInvalid(
      validateCommentListQuery({ page }),
      "page",
    );
  }

  for (const limit of [0, -1, 51, "abc", "2.5", []]) {
    assertInvalid(
      validateCommentListQuery({ limit }),
      "limit",
    );
  }

  assertInvalid(
    validateCommentListQuery({ sort: "newest" }),
    "sort",
  );

  assertInvalid(validateCommentListQuery([]), "query");
});

test("rejects pagination offset overflow", () => {
  assertInvalid(
    validateCommentListQuery({
      page: Number.MAX_SAFE_INTEGER,
      limit: 50,
    }),
    "page",
  );
});
