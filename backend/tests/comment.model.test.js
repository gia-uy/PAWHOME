
import test from "node:test";
import assert from "node:assert/strict";
import Comment from "../src/models/Comment.js";

const postId = "507f1f77bcf86cd799439011";
const authorId = "507f1f77bcf86cd799439012";
const rootId = "507f1f77bcf86cd799439013";
const replyToUserId = "507f1f77bcf86cd799439014";

function createComment(overrides = {}) {
  return new Comment({
    postId,
    authorId,
    content: "Mong bé sớm về nhà!",
    ...overrides,
  });
}

test("accepts a valid root comment", async () => {
  const comment = createComment();

  await comment.validate();

  assert.equal(comment.parentId, null);
  assert.equal(comment.replyToUserId, null);
  assert.equal(comment.deletedAt, undefined);
});

test("accepts a valid reply", async () => {
  const comment = createComment({
    parentId: rootId,
    replyToUserId,
  });

  await comment.validate();

  assert.equal(String(comment.parentId), rootId);
  assert.equal(String(comment.replyToUserId), replyToUserId);
});

test("trims comment content", async () => {
  const comment = createComment({
    content: "  Cảm ơn bạn!  ",
  });

  await comment.validate();

  assert.equal(comment.content, "Cảm ơn bạn!");
});

test("accepts content of 1 and 500 characters", async () => {
  await createComment({ content: "A" }).validate();
  await createComment({ content: "A".repeat(500) }).validate();
});

test("rejects empty or whitespace-only content", async () => {
  for (const content of ["", "   "]) {
    await assert.rejects(
      createComment({ content }).validate(),
      (error) => Boolean(error.errors?.content),
    );
  }
});

test("rejects content longer than 500 characters", async () => {
  await assert.rejects(
    createComment({ content: "A".repeat(501) }).validate(),
    (error) => Boolean(error.errors?.content),
  );
});

test("rejects missing required fields", async () => {
  await assert.rejects(
    new Comment().validate(),
    (error) =>
      Boolean(
        error.errors?.postId &&
        error.errors?.authorId &&
        error.errors?.content
      ),
  );
});

test("rejects invalid ObjectId", async () => {
  await assert.rejects(
    createComment({ postId: "invalid-id" }).validate(),
    (error) => Boolean(error.errors?.postId),
  );
});

test("rejects replyToUserId on a root comment", async () => {
  await assert.rejects(
    createComment({ replyToUserId }).validate(),
    (error) => Boolean(error.errors?.replyToUserId),
  );
});

test("rejects a reply without replyToUserId", async () => {
  await assert.rejects(
    createComment({ parentId: rootId }).validate(),
    (error) => Boolean(error.errors?.replyToUserId),
  );
});

test("does not define soft-delete fields or indexes", () => {
  assert.equal(
    Comment.schema.path("deletedAt"),
    undefined,
  );

  assert.ok(
    Comment.schema.indexes().every(
      ([fields]) => !Object.hasOwn(fields, "deletedAt"),
    ),
  );
});