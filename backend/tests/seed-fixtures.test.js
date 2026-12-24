import assert from "node:assert/strict";
import test from "node:test";
import { seedUsersFixture } from "../src/seeds/users.seed.js";
import { postSeedFixtures, uploadSeedFixtures, seedUserId } from "../src/seeds/content-fixtures.js";
import { commentSeedFixtures } from "../src/seeds/comments.seed.js";
import { savedPostSeedFixtures } from "../src/seeds/savedPosts.seed.js";
import { conversationFixtures, messageFixtures, reportFixtures } from "../src/seeds/chat-reports.seed.js";

test("report seed distributes posts across eight active authors and keeps references valid", () => {
  const users = new Map(seedUsersFixture.map((user) => [user._id, user]));
  const posts = new Map(postSeedFixtures.map((post) => [post.postId, post]));
  const active = (id) => users.get(id)?.role === "user" && users.get(id)?.isEmailVerified && !users.get(id)?.isLocked;
  const authorCounts = new Map();

  assert.equal(seedUsersFixture.length, 15);
  assert.equal(postSeedFixtures.length, 12);
  assert.equal(uploadSeedFixtures.length, 19);
  for (const post of postSeedFixtures) {
    assert(active(post.authorId));
    authorCounts.set(post.authorId, (authorCounts.get(post.authorId) ?? 0) + 1);
    for (const upload of post.uploads) assert.equal(upload.authorId, post.authorId);
  }
  assert.deepEqual([...authorCounts.values()].sort((a, b) => a - b), [1, 1, 1, 1, 2, 2, 2, 2]);
  for (const number of [12, 13, 14, 15]) assert(!authorCounts.has(seedUserId(number)));

  for (const comment of commentSeedFixtures) {
    assert(active(comment.authorId));
    assert(posts.has(comment.postId));
    if (comment.parentId) assert(commentSeedFixtures.some((item) => item._id === String(comment.parentId)));
  }
  for (const saved of savedPostSeedFixtures) {
    assert(active(saved.userId));
    assert.notEqual(saved.userId, posts.get(saved.postId)?.authorId);
  }
  for (const conversation of conversationFixtures) {
    const post = posts.get(conversation.postId);
    assert.equal(conversation.ownerId, post?.authorId);
    assert(active(conversation.requesterId));
    assert.notEqual(conversation.ownerId, conversation.requesterId);
    assert.equal(post.data.status, "active");
    assert.equal(post.data.isHidden, false);
    assert.equal(messageFixtures.filter((message) => message.conversationId === conversation._id).length, 6);
  }
  assert.equal(messageFixtures.length, 30);
  for (const report of reportFixtures) {
    assert(active(report.reporterId));
    assert.notEqual(report.reporterId, posts.get(report.postId)?.authorId);
  }
  assert.equal(reportFixtures.length, 4);
});
