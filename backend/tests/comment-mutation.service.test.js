
import test from "node:test";
import assert from "node:assert/strict";

import {
  createCommentMutationService,
} from "../src/services/comment.service.js";

const postId = "507f1f77bcf86cd799439011";
const rootId = "507f1f77bcf86cd799439012";
const authorId = "507f1f77bcf86cd799439013";
const replyId = "507f1f77bcf86cd799439014";
const otherUserId = "507f1f77bcf86cd799439015";
const newId = "507f1f77bcf86cd799439016";
const thirdUserId = "507f1f77bcf86cd799439017";

const createdAt = "2026-12-19T08:00:00.000Z";
const updatedAt = "2026-12-19T08:30:00.000Z";

class TestAppError extends Error {
  constructor(status, code, message, errors = []) {
    super(message);
    this.status = status;
    this.code = code;
    this.errors = errors;
  }
}

function hasError(status, code) {
  return (error) =>
    error.status === status && error.code === code;
}

function createRoot(overrides = {}) {
  return {
    _id: rootId,
    postId,
    authorId,
    content: "Mong bé sớm về nhà!",
    parentId: null,
    replyToUserId: null,
    createdAt,
    updatedAt: createdAt,
    __v: 0,
    ...overrides,
  };
}

function createReply(overrides = {}) {
  return createRoot({
    _id: replyId,
    authorId: otherUserId,
    parentId: rootId,
    replyToUserId: authorId,
    content: "Cảm ơn bạn!",
    ...overrides,
  });
}

function createFixture({
  initialRows = [createRoot(), createReply()],
  postExists = true,
  guardMatched = true,
  forceDtoFailure = false,
  forceSaveFailure = false,
  forceCascadeFailure = false,
  forceDeleteMiss = false,
} = {}) {
  const rows = new Map(
    initialRows.map((row) => [
      String(row._id),
      { ...row },
    ]),
  );

  const session = { id: "test-session" };

  const calls = {
    events: [],
    saves: [],
    guards: [],
    deletes: [],
    postFilters: [],
  };

  function matches(row, filter) {
    return Object.entries(filter).every(([key, value]) =>
      value == null
        ? row[key] == null
        : String(row[key]) === String(value),
    );
  }

  function sessionQuery(work) {
    return {
      session(value) {
        assert.equal(value, session);
        return this;
      },

      async exec() {
        return work();
      },
    };
  }

  function userMini(id) {
    return {
      _id: String(id),
      name: `User ${String(id).slice(-3)}`,
      avatarUrl: null,
    };
  }

  class CommentModel {
    static db = { readyState: 1 };

    constructor(input) {
      Object.assign(this, {
        _id: newId,
        createdAt,
        updatedAt: createdAt,
        __v: 0,
        ...input,
      });
    }

    async save(options) {
      assert.equal(options.session, session);

      if (forceSaveFailure) {
        throw new Error("Simulated save failure");
      }

      const id = String(this._id);

      if (rows.has(id)) {
        this.updatedAt = updatedAt;
      }

      rows.set(id, { ...this });

      calls.saves.push({
        ...this,
      });

      calls.events.push("save");

      return this;
    }

    static findOne(filter) {
      return sessionQuery(() => {
        const row = [...rows.values()].find((item) =>
          matches(item, filter),
        );

        return row ? new CommentModel(row) : null;
      });
    }

    static exists(filter) {
      return sessionQuery(() => {
        const row = [...rows.values()].find((item) =>
          matches(item, filter),
        );

        return row ? { _id: row._id } : null;
      });
    }

    static updateOne(filter, update, options) {
      calls.guards.push({
        filter,
        update,
        options,
      });

      return {
        async exec() {
          assert.equal(options.session, session);

          const row = [...rows.values()].find((item) =>
            matches(item, filter),
          );

          if (!row || !guardMatched) {
            return { matchedCount: 0 };
          }

          row.__v += update.$inc.__v;

          return { matchedCount: 1 };
        },
      };
    }

    static deleteOne(filter) {
      calls.deletes.push({ method: "deleteOne", filter });

      return sessionQuery(() => {
        const row = [...rows.values()].find((item) =>
          matches(item, filter),
        );
        if (!row || forceDeleteMiss) {
          return { deletedCount: 0 };
        }

        rows.delete(String(row._id));
        calls.events.push("deleteOne");
        return { deletedCount: 1 };
      });
    }

    static deleteMany(filter) {
      calls.deletes.push({ method: "deleteMany", filter });

      return sessionQuery(() => {
        let deletedCount = 0;
        for (const [id, row] of rows) {
          if (matches(row, filter)) {
            rows.delete(id);
            deletedCount += 1;

            if (forceCascadeFailure) {
              throw new Error("Simulated cascade failure");
            }
          }
        }

        calls.events.push("deleteMany");
        return { deletedCount };
      });
    }

    static aggregate(pipeline) {
      return sessionQuery(() => {
        if (forceDtoFailure) {
          return [];
        }

        const filter = pipeline[0].$match;

        const row = [...rows.values()].find((item) =>
          matches(item, filter),
        );

        if (!row) {
          return [];
        }

        const replyCount = [...rows.values()].filter(
          (item) =>
            matches(item, {
              postId: row.postId,
              parentId: row._id,
            }),
        ).length;

        return [
          {
            ...row,

            _replyCount: replyCount,

            _author: [userMini(row.authorId)],

            _replyToUser:
              row.replyToUserId == null
                ? []
                : [userMini(row.replyToUserId)],
          },
        ];
      });
    }
  }

  const PostModel = {
    db: { readyState: 1 },

    exists(filter) {
      calls.postFilters.push(filter);

      return sessionQuery(() =>
        postExists ? { _id: postId } : null,
      );
    },
  };

  async function runTransaction(work) {
    const snapshot = new Map(
      [...rows.entries()].map(([id, row]) => [
        id,
        { ...row },
      ]),
    );

    calls.events.push("transaction:start");

    try {
      const result = await work(session);

      calls.events.push("transaction:commit");

      return result;
    } catch (error) {
      rows.clear();

      for (const [id, row] of snapshot) {
        rows.set(id, row);
      }

      calls.events.push("transaction:rollback");

      throw error;
    }
  }

  async function revalidate() {
    calls.events.push("revalidate");
    return true;
  }

  const service = createCommentMutationService({
    CommentModel,
    PostModel,
    AppError: TestAppError,
    runTransaction,
    revalidate,
  });

  return {
    service,
    rows,
    calls,
  };
}

test("creates a root comment and revalidates after commit", async () => {
  const { service, rows, calls } = createFixture();

  const dto = await service.createComment(
    authorId,
    postId,
    { content: "  Chúc bạn may mắn!  " },
  );

  assert.equal(dto.content, "Chúc bạn may mắn!");
  assert.equal(dto.authorId, authorId);
  assert.equal(dto.parentId, null);
  assert.equal(dto.replyToUserId, null);
  assert.equal(Object.hasOwn(dto, "isDeleted"), false);
  assert.equal(Object.hasOwn(rows.get(newId), "deletedAt"), false);

  assert.ok(rows.has(newId));

  assert.deepEqual(calls.events, [
    "transaction:start",
    "save",
    "transaction:commit",
    "revalidate",
  ]);
});

test("creates a valid reply and preserves the root timestamp", async () => {
  const { service, rows, calls } = createFixture();

  const dto = await service.createComment(
    otherUserId,
    postId,
    {
      content: "Trả lời bình luận",
      parentId: rootId,
      replyToUserId: authorId,
    },
  );

  assert.equal(dto.parentId, rootId);
  assert.equal(dto.replyToUserId, authorId);
  assert.equal(dto.replyCount, 0);

  assert.equal(rows.get(rootId).updatedAt, createdAt);

  assert.equal(calls.guards.length, 1);
  assert.equal(calls.guards[0].options.timestamps, false);
  assert.equal(Object.hasOwn(calls.guards[0].filter, "deletedAt"), false);
  assert.equal(String(calls.guards[0].filter._id), rootId);

  assert.deepEqual(calls.guards[0].update, {
    $inc: { __v: 1 },
  });
});

test("allows replying to a reply author using the root ID", async () => {
  const { service } = createFixture();

  const dto = await service.createComment(
    authorId,
    postId,
    {
      content: "Cảm ơn bạn đã phản hồi!",
      parentId: rootId,
      replyToUserId: otherUserId,
    },
  );

  assert.equal(dto.parentId, rootId);
  assert.equal(dto.replyToUserId, otherUserId);
});

test("rejects nested replies and roots from another post", async () => {
  const { service } = createFixture();

  await assert.rejects(
    service.createComment(authorId, postId, {
      content: "Trả lời",
      parentId: replyId,
      replyToUserId: otherUserId,
    }),
    hasError(400, "VALIDATION_ERROR"),
  );

  const foreignPost = createFixture({
    initialRows: [
      createRoot({
        postId: "507f1f77bcf86cd799439099",
      }),
    ],
  });

  await assert.rejects(
    foreignPost.service.createComment(authorId, postId, {
      content: "Trả lời",
      parentId: rootId,
      replyToUserId: authorId,
    }),
    hasError(400, "VALIDATION_ERROR"),
  );
});

test("rejects new replies to a missing root", async () => {
  const { service, calls } = createFixture({
    initialRows: [],
  });

  await assert.rejects(
    service.createComment(otherUserId, postId, {
      content: "Trả lời",
      parentId: rootId,
      replyToUserId: authorId,
    }),
    hasError(400, "VALIDATION_ERROR"),
  );

  assert.equal(calls.saves.length, 0);
  assert.equal(calls.events.includes("revalidate"), false);
});

test("rejects a reply target outside the thread", async () => {
  const { service } = createFixture();

  await assert.rejects(
    service.createComment(authorId, postId, {
      content: "Trả lời",
      parentId: rootId,
      replyToUserId: thirdUserId,
    }),
    hasError(400, "VALIDATION_ERROR"),
  );
});

test("rejects reply creation when the root guard fails", async () => {
  const { service, rows, calls } = createFixture({
    guardMatched: false,
  });

  await assert.rejects(
    service.createComment(otherUserId, postId, {
      content: "Trả lời",
      parentId: rootId,
      replyToUserId: authorId,
    }),
    hasError(400, "VALIDATION_ERROR"),
  );

  assert.equal(rows.has(newId), false);
  assert.ok(calls.events.includes("transaction:rollback"));
  assert.equal(calls.events.includes("revalidate"), false);
});

test("rejects unauthenticated mutations and invalid request fields", async () => {
  const { service, calls } = createFixture();

  await assert.rejects(
    service.createComment(null, postId, {
      content: "Bình luận",
    }),
    hasError(401, "UNAUTHORIZED"),
  );

  await assert.rejects(
    service.createComment(authorId, postId, {
      content: "Bình luận",
      authorId: otherUserId,
    }),
    hasError(400, "VALIDATION_ERROR"),
  );

  assert.equal(calls.saves.length, 0);
});

test("rejects mutations on non-public posts", async () => {
  const { service, calls } = createFixture({
    postExists: false,
  });

  await assert.rejects(
    service.createComment(authorId, postId, {
      content: "Bình luận",
    }),
    hasError(404, "NOT_FOUND"),
  );

  await assert.rejects(
    service.updateComment(authorId, rootId, {
      content: "Nội dung mới",
    }),
    hasError(404, "NOT_FOUND"),
  );

  await assert.rejects(
    service.deleteComment(authorId, rootId),
    hasError(404, "NOT_FOUND"),
  );

  assert.equal(calls.saves.length, 0);
});

test("updates the owner's comment and marks it as edited", async () => {
  const { service, rows, calls } = createFixture();

  const dto = await service.updateComment(
    authorId,
    rootId,
    { content: "  Nội dung mới  " },
  );

  assert.equal(dto.content, "Nội dung mới");
  assert.equal(dto.isEdited, true);
  assert.equal(rows.get(rootId).content, "Nội dung mới");
  assert.equal(dto.replyCount, 1);

  assert.equal(calls.saves.length, 1);
  assert.equal(calls.events.includes("revalidate"), false);
});

test("does not save unchanged comment content", async () => {
  const { service, calls } = createFixture();

  const dto = await service.updateComment(
    authorId,
    rootId,
    { content: "  Mong bé sớm về nhà!  " },
  );

  assert.equal(dto.isEdited, false);
  assert.equal(calls.saves.length, 0);
});

test("prevents editing or deleting another user's comment", async () => {
  const { service, calls } = createFixture();

  await assert.rejects(
    service.updateComment(otherUserId, rootId, {
      content: "Nội dung mới",
    }),
    hasError(403, "FORBIDDEN"),
  );

  await assert.rejects(
    service.deleteComment(otherUserId, rootId),
    hasError(403, "FORBIDDEN"),
  );

  assert.equal(calls.saves.length, 0);
  assert.equal(calls.deletes.length, 0);
  assert.equal(calls.events.includes("revalidate"), false);
});

test("hard-deletes a root and all replies in the same thread only", async () => {
  const otherRootId = "507f1f77bcf86cd799439018";
  const otherReplyId = "507f1f77bcf86cd799439019";
  const foreignReplyId = "507f1f77bcf86cd799439020";
  const { service, rows, calls } = createFixture({
    initialRows: [
      createRoot(),
      createReply(),
      createReply({ _id: newId, authorId: thirdUserId }),
      createRoot({ _id: otherRootId }),
      createReply({ _id: otherReplyId, parentId: otherRootId }),
      createReply({ _id: foreignReplyId, postId: "507f1f77bcf86cd799439099" }),
    ],
  });

  const data = await service.deleteComment(authorId, rootId);

  assert.deepEqual(data, {
    commentId: rootId,
    deleted: true,
    deletedCount: 3,
  });
  assert.equal(rows.has(rootId), false);
  assert.equal(rows.has(replyId), false);
  assert.equal(rows.has(newId), false);
  assert.ok(rows.has(otherRootId));
  assert.ok(rows.has(otherReplyId));
  assert.ok(rows.has(foreignReplyId));

  assert.deepEqual(calls.deletes.map(({ method }) => method), [
    "deleteOne", "deleteMany",
  ]);
  assert.deepEqual(calls.deletes[1].filter, {
    postId,
    parentId: rootId,
  });
  assert.deepEqual(calls.events, [
    "transaction:start",
    "deleteOne",
    "deleteMany",
    "transaction:commit",
    "revalidate",
  ]);
});

test("hard-deletes a root with no replies and returns deletedCount 1", async () => {
  const { service, rows } = createFixture({ initialRows: [createRoot()] });

  assert.deepEqual(await service.deleteComment(authorId, rootId), {
    commentId: rootId,
    deleted: true,
    deletedCount: 1,
  });
  assert.equal(rows.has(rootId), false);
});

test("hard-deletes only the selected reply and preserves other comments", async () => {
  const otherReplyId = newId;
  const { service, rows, calls } = createFixture({
    initialRows: [
      createRoot(),
      createReply(),
      createReply({ _id: otherReplyId, replyToUserId: otherUserId }),
    ],
  });

  assert.deepEqual(await service.deleteComment(otherUserId, replyId), {
    commentId: replyId,
    deleted: true,
    deletedCount: 1,
  });
  assert.equal(rows.has(replyId), false);
  assert.ok(rows.has(rootId));
  assert.ok(rows.has(otherReplyId));
  assert.equal(rows.get(rootId).updatedAt, createdAt);
  assert.deepEqual(calls.deletes.map(({ method }) => method), ["deleteOne"]);
  assert.deepEqual(calls.events, [
    "transaction:start", "deleteOne", "transaction:commit", "revalidate",
  ]);
});

test("rolls back the root and replies when cascade deletion fails", async () => {
  const { service, rows, calls } = createFixture({
    forceCascadeFailure: true,
  });

  await assert.rejects(
    service.deleteComment(authorId, rootId),
    /Simulated cascade failure/,
  );

  assert.ok(rows.has(rootId));
  assert.ok(rows.has(replyId));
  assert.deepEqual(calls.events, [
    "transaction:start", "deleteOne", "transaction:rollback",
  ]);
});

test("does not cascade or revalidate when the selected record was not deleted", async () => {
  const { service, rows, calls } = createFixture({
    forceDeleteMiss: true,
  });

  await assert.rejects(
    service.deleteComment(authorId, rootId),
    hasError(404, "NOT_FOUND"),
  );

  assert.ok(rows.has(rootId));
  assert.ok(rows.has(replyId));
  assert.deepEqual(calls.deletes.map(({ method }) => method), ["deleteOne"]);
  assert.equal(calls.events.includes("revalidate"), false);
  assert.ok(calls.events.includes("transaction:rollback"));
});

test("rejects editing or deleting an unavailable comment", async () => {
  const { service } = createFixture({
    initialRows: [],
  });

  await assert.rejects(
    service.updateComment(authorId, rootId, {
      content: "Nội dung mới",
    }),
    hasError(404, "NOT_FOUND"),
  );

  await assert.rejects(
    service.deleteComment(authorId, rootId),
    hasError(404, "NOT_FOUND"),
  );
});

test("rolls back when the saved comment DTO cannot be loaded", async () => {
  const { service, rows, calls } = createFixture({
    forceDtoFailure: true,
  });

  await assert.rejects(
    service.createComment(authorId, postId, {
      content: "Bình luận",
    }),
    /Cannot load saved comment/,
  );

  assert.equal(rows.has(newId), false);
  assert.ok(calls.events.includes("transaction:rollback"));
  assert.equal(calls.events.includes("revalidate"), false);
});

test("does not revalidate when saving fails", async () => {
  const { service, rows, calls } = createFixture({
    forceSaveFailure: true,
  });

  await assert.rejects(
    service.createComment(authorId, postId, {
      content: "Bình luận",
    }),
    /Simulated save failure/,
  );

  assert.equal(rows.has(newId), false);
  assert.ok(calls.events.includes("transaction:rollback"));
  assert.equal(calls.events.includes("revalidate"), false);
});

test("returns not found on repeated deletion and rejects new replies to the removed root", async () => {
  const { service, rows, calls } = createFixture();

  await service.deleteComment(authorId, rootId);
  await assert.rejects(
    service.deleteComment(authorId, rootId),
    hasError(404, "NOT_FOUND"),
  );
  await assert.rejects(
    service.createComment(otherUserId, postId, {
      content: "Trả lời",
      parentId: rootId,
      replyToUserId: authorId,
    }),
    hasError(400, "VALIDATION_ERROR"),
  );

  assert.equal(rows.has(rootId), false);
  assert.equal(rows.has(replyId), false);
  assert.equal(rows.has(newId), false);
  assert.equal(calls.events.filter((event) => event === "revalidate").length, 1);
});
