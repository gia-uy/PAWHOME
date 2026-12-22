
import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";

import {
  createPublicCommentService,
} from "../src/services/comment.service.js";

const postId = "507f1f77bcf86cd799439011";
const rootId = "507f1f77bcf86cd799439012";
const authorId = "507f1f77bcf86cd799439013";
const replyId = "507f1f77bcf86cd799439014";

const createdAt = "2026-12-19T08:00:00.000Z";

class TestAppError extends Error {
  constructor(status, code, message, errors = []) {
    super(message);
    this.status = status;
    this.code = code;
    this.errors = errors;
  }
}

function createRootRow(overrides = {}) {
  return {
    _id: rootId,
    postId,
    authorId,
    content: "Mong bé sớm về nhà!",
    parentId: null,
    replyToUserId: null,
    createdAt,
    updatedAt: createdAt,
    _replyCount: 2,

    _author: [
      {
        _id: authorId,
        name: "Ngọc Hà",
        avatarUrl: null,
      },
    ],

    _replyToUser: [],

    ...overrides,
  };
}

function createReplyRow() {
  return createRootRow({
    _id: replyId,
    parentId: rootId,
    replyToUserId: authorId,
    content: "Cảm ơn bạn!",
    _replyCount: 0,

    _replyToUser: [
      {
        _id: authorId,
        name: "Ngọc Hà",
        avatarUrl: null,
      },
    ],
  });
}

function createFixture({
  postExists = true,
  rootExists = true,
  items = [],
  total = items.length,
  readyState = 1,
} = {}) {
  const calls = {
    postFilters: [],
    rootFilters: [],
    pipelines: [],
  };

  const PostModel = {
    db: { readyState },

    exists(filter) {
      calls.postFilters.push(filter);

      return {
        async exec() {
          return postExists
            ? { _id: new mongoose.Types.ObjectId(postId) }
            : null;
        },
      };
    },
  };

  const CommentModel = {
    db: { readyState },

    findOne(filter) {
      calls.rootFilters.push(filter);

      return {
        select() {
          return this;
        },

        lean() {
          return this;
        },

        async exec() {
          if (!rootExists) {
            return null;
          }

          return {
            _id: new mongoose.Types.ObjectId(rootId),
            postId: new mongoose.Types.ObjectId(postId),
          };
        },
      };
    },

    aggregate(pipeline) {
      calls.pipelines.push(pipeline);

      return {
        async exec() {
          return [
            {
              items,
              totals: total > 0 ? [{ total }] : [],
            },
          ];
        },
      };
    },
  };

  const service = createPublicCommentService({
    CommentModel,
    PostModel,
    AppError: TestAppError,
  });

  return { service, calls };
}

function hasError(status, code) {
  return (error) =>
    error.status === status && error.code === code;
}

test("lists root comments with pagination and newest-first sorting", async () => {
  const { service, calls } = createFixture({
    items: [createRootRow()],
    total: 25,
  });

  const result = await service.listRootComments(postId, {
    page: "2",
    limit: "12",
  });

  assert.equal(result.items.length, 1);
  assert.equal(result.page, 2);
  assert.equal(result.limit, 12);
  assert.equal(result.total, 25);
  assert.equal(result.totalPages, 3);

  const pipeline = calls.pipelines[0];

  assert.equal(
    String(pipeline[0].$match.postId),
    postId,
  );

  assert.equal(pipeline[0].$match.parentId, null);
  assert.equal(Object.hasOwn(pipeline[0].$match, "deletedAt"), false);
  assert.equal(pipeline.length, 5);

  const facet = pipeline.at(-1).$facet;

  assert.deepEqual(facet.items[0].$sort, {
    createdAt: -1,
    _id: -1,
  });

  assert.equal(facet.items[1].$skip, 12);
  assert.equal(facet.items[2].$limit, 12);
});

test("returns existing roots without deletion metadata", async () => {
  const { service } = createFixture({
    items: [createRootRow()],
  });

  const result = await service.listRootComments(postId);
  const comment = result.items[0];

  assert.equal(Object.hasOwn(comment, "isDeleted"), false);
  assert.equal(Object.hasOwn(comment, "deletedAt"), false);
  assert.equal(comment.content, "Mong bé sớm về nhà!");
  assert.equal(comment.authorId, authorId);
  assert.equal(comment.replyCount, 2);
});

test("returns correct empty-page metadata", async () => {
  const { service } = createFixture();

  assert.deepEqual(
    await service.listRootComments(postId),
    {
      items: [],
      page: 1,
      limit: 12,
      total: 0,
      totalPages: 0,
    },
  );
});

test("rejects invalid root list ID or query", async () => {
  const { service, calls } = createFixture();

  await assert.rejects(
    service.listRootComments("invalid-id"),
    hasError(400, "VALIDATION_ERROR"),
  );

  await assert.rejects(
    service.listRootComments(postId, { limit: 51 }),
    hasError(400, "VALIDATION_ERROR"),
  );

  assert.equal(calls.postFilters.length, 0);
  assert.equal(calls.pipelines.length, 0);
});

test("does not expose root comments for non-public posts", async () => {
  const { service, calls } = createFixture({
    postExists: false,
  });

  await assert.rejects(
    service.listRootComments(postId),
    hasError(404, "NOT_FOUND"),
  );

  assert.equal(calls.postFilters[0].isHidden, false);
  assert.equal(calls.postFilters[0].deletedAt, null);
  assert.equal(calls.pipelines.length, 0);
});

test("lists existing replies with oldest-first sorting", async () => {
  const { service, calls } = createFixture({
    items: [createReplyRow()],
  });

  const result = await service.listReplies(rootId);

  assert.equal(result.items.length, 1);
  assert.equal(result.items[0].parentId, rootId);
  assert.equal(result.items[0].replyCount, 0);

  const pipeline = calls.pipelines[0];

  assert.equal(
    String(pipeline[0].$match.parentId),
    rootId,
  );

  assert.equal(
    String(pipeline[0].$match.postId),
    postId,
  );

  assert.equal(Object.hasOwn(pipeline[0].$match, "deletedAt"), false);

  assert.deepEqual(
    pipeline.at(-1).$facet.items[0].$sort,
    {
      createdAt: 1,
      _id: 1,
    },
  );
});

test("requires a valid root comment for the reply thread", async () => {
  const { service, calls } = createFixture({
    rootExists: false,
  });

  await assert.rejects(
    service.listReplies(replyId),
    hasError(404, "NOT_FOUND"),
  );

  assert.equal(calls.rootFilters[0].parentId, null);
  assert.equal(calls.pipelines.length, 0);
});

test("does not expose replies for a non-public post", async () => {
  const { service, calls } = createFixture({
    postExists: false,
  });

  await assert.rejects(
    service.listReplies(rootId),
    hasError(404, "NOT_FOUND"),
  );

  assert.equal(calls.pipelines.length, 0);
});

test("does not read replies of a missing root even if reply rows exist", async () => {
  const { service, calls } = createFixture({
    rootExists: false,
    items: [createReplyRow()],
  });

  await assert.rejects(
    service.listReplies(rootId),
    hasError(404, "NOT_FOUND"),
  );
  assert.equal(calls.pipelines.length, 0);
});

test("returns an empty page for an existing root without replies", async () => {
  const { service } = createFixture();

  assert.deepEqual(
    await service.listReplies(rootId),
    {
      items: [],
      page: 1,
      limit: 12,
      total: 0,
      totalPages: 0,
    },
  );
});

test("rejects invalid reply IDs and pagination", async () => {
  const { service, calls } = createFixture();

  await assert.rejects(
    service.listReplies("invalid-id"),
    hasError(400, "VALIDATION_ERROR"),
  );

  await assert.rejects(
    service.listReplies(rootId, { page: 0 }),
    hasError(400, "VALIDATION_ERROR"),
  );

  assert.equal(calls.rootFilters.length, 0);
});

test("rejects operations when MongoDB connection is unavailable", async () => {
  const { service } = createFixture({
    readyState: 0,
  });

  await assert.rejects(
    service.listRootComments(postId),
    /MongoDB connection is not ready/,
  );

  await assert.rejects(
    service.listReplies(rootId),
    /MongoDB connection is not ready/,
  );
});
