import test from "node:test";
import assert from "node:assert/strict";

import SavedPost from "../src/models/SavedPost.js";

const userId = "100000000000000000000001";
const postId = "300000000000000000000001";

test("accepts a valid saved post link", async () => {
  const saved = new SavedPost({ userId, postId });

  await saved.validate();

  assert.equal(String(saved.userId), userId);
  assert.equal(String(saved.postId), postId);
});

test("requires both userId and postId", async () => {
  const saved = new SavedPost();

  await assert.rejects(
    saved.validate(),
    (error) =>
      Boolean(error.errors?.userId && error.errors?.postId),
  );
});

test("rejects invalid userId and postId", async () => {
  const saved = new SavedPost({
    userId: "invalid",
    postId: "invalid",
  });

  await assert.rejects(
    saved.validate(),
    (error) =>
      Boolean(error.errors?.userId && error.errors?.postId),
  );
});

test("declares immutable references to User and Post", () => {
  const user = SavedPost.schema.path("userId");
  const post = SavedPost.schema.path("postId");

  assert.equal(user.options.ref, "User");
  assert.equal(user.options.immutable, true);
  assert.equal(post.options.ref, "Post");
  assert.equal(post.options.immutable, true);
});

test("uses the contractual model and collection names", () => {
  assert.equal(SavedPost.modelName, "SavedPost");
  assert.equal(SavedPost.collection.name, "savedposts");
});

test("uses createdAt only, without soft-delete metadata", () => {
  assert.equal(SavedPost.schema.path("createdAt").instance, "Date");
  assert.equal(SavedPost.schema.path("updatedAt"), undefined);
  assert.equal(SavedPost.schema.path("deletedAt"), undefined);
});

test("declares a unique userId and postId compound index", () => {
  const uniqueIndex = SavedPost.schema.indexes().find(
    ([fields, options]) =>
      options.unique === true &&
      fields.userId === 1 &&
      fields.postId === 1 &&
      Object.keys(fields).length === 2,
  );

  assert.ok(uniqueIndex);
});

test("declares an index for private newest-first saved list pagination", () => {
  const listIndex = SavedPost.schema.indexes().find(
    ([fields]) =>
      fields.userId === 1 &&
      fields.createdAt === -1 &&
      fields._id === -1 &&
      Object.keys(fields).length === 3,
  );

  assert.ok(listIndex);
});
