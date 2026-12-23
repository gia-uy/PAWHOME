import test from "node:test";
import assert from "node:assert/strict";

import { AppError } from "../src/utils/appError.js";

import {
  createCommentMutationService,
} from "../src/services/comment.service.js";

const ADMIN = "100000000000000000000001";
const AUTHOR = "100000000000000000000002";
const OTHER = "100000000000000000000003";

const POST_ID = "300000000000000000000001";
const ROOT = "400000000000000000000001";
const REPLY_1 = "400000000000000000000002";
const REPLY_2 = "400000000000000000000003";
const OTHER_ROOT = "400000000000000000000004";

function makeFixture({
  admin = true,
  failCascade = false,
  failSelectedDelete = false,
  failRevalidation = false,
  connected = true,
} = {}) {
  const events = [];
  const session = { name: "transaction" };

  let records = [
    {
      _id: ROOT,
      postId: POST_ID,
      authorId: AUTHOR,
      parentId: null,
    },
    {
      _id: REPLY_1,
      postId: POST_ID,
      authorId: OTHER,
      parentId: ROOT,
    },
    {
      _id: REPLY_2,
      postId: POST_ID,
      authorId: AUTHOR,
      parentId: ROOT,
    },
    {
      _id: OTHER_ROOT,
      postId: POST_ID,
      authorId: OTHER,
      parentId: null,
    },
  ];

  function query(work) {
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

  function matches(record, filter) {
    return Object.entries(filter).every(([key, value]) => {
      if (value === null) return record[key] == null;

      return String(record[key]) === String(value);
    });
  }

  const CommentModel = {
    db: {
      readyState: connected ? 1 : 0,
    },

    findOne(filter) {
      return query(() =>
        records.find((record) => matches(record, filter)) ?? null
      );
    },

    deleteOne(filter) {
      return query(() => {
        events.push("delete-one");

        if (failSelectedDelete) {
          return { deletedCount: 0 };
        }

        const index = records.findIndex((record) =>
          matches(record, filter)
        );

        if (index < 0) {
          return { deletedCount: 0 };
        }

        records.splice(index, 1);

        return { deletedCount: 1 };
      });
    },

    deleteMany(filter) {
      return query(() => {
        events.push("delete-many");

        if (failCascade) {
          throw new Error("Cascade failed");
        }

        const before = records.length;

        records = records.filter((record) =>
          !matches(record, filter)
        );

        return {
          deletedCount: before - records.length,
        };
      });
    },
  };

  const UserModel = {
    findOne(filter) {
      assert.equal(String(filter._id), ADMIN);
      assert.equal(filter.role, "admin");
      assert.equal(filter.isLocked, false);
      assert.equal(filter.isEmailVerified, true);
      assert.equal(filter.deletedAt, null);

      const result = query(() => {
        events.push("check-admin");

        return admin ? { _id: ADMIN } : null;
      });

      result.select = () => result;

      return result;
    },
  };

  const PostModel = {
    db: { readyState: 1 },

    exists() {
      throw new Error(
        "Admin deletion must not depend on public visibility"
      );
    },
  };

  const service = createCommentMutationService({
    CommentModel,
    PostModel,
    UserModel,
    AppError,

    async runTransaction(work) {
      events.push("begin");

      const snapshot = records.map((record) => ({
        ...record,
      }));

      try {
        const data = await work(session);
        events.push("commit");
        return data;
      } catch (error) {
        records = snapshot;
        events.push("rollback");
        throw error;
      }
    },

    async revalidate() {
      events.push("revalidate");

      if (failRevalidation) {
        throw new Error("Revalidation failed");
      }
    },
  });

  return {
    service,
    events,
    getIds: () => records.map((record) => record._id),
  };
}

// 1. Admin xóa root của người khác và toàn bộ replies.
test("Admin hard-deletes root and all its replies", async () => {
  const f = makeFixture();

  const result = await f.service.deleteCommentByAdmin(
    ADMIN,
    ROOT
  );

  assert.deepEqual(result, {
    commentId: ROOT,
    deleted: true,
    deletedCount: 3,
  });

  assert.deepEqual(f.getIds(), [OTHER_ROOT]);

  assert.deepEqual(f.events, [
    "begin",
    "check-admin",
    "delete-one",
    "delete-many",
    "commit",
    "revalidate",
  ]);
});

// 2. Admin chỉ xóa reply được chọn.
test("Admin deletion of one reply preserves the root", async () => {
  const f = makeFixture();

  const result = await f.service.deleteCommentByAdmin(
    ADMIN,
    REPLY_1
  );

  assert.equal(result.deletedCount, 1);

  assert.deepEqual(f.getIds(), [
    ROOT,
    REPLY_2,
    OTHER_ROOT,
  ]);

  assert.equal(f.events.includes("delete-many"), false);
});

// 3. Không phải Admin thì không được xóa.
test("Non-admin is forbidden from admin deletion", async () => {
  const f = makeFixture({ admin: false });

  await assert.rejects(
    f.service.deleteCommentByAdmin(ADMIN, ROOT),
    { status: 403, code: "FORBIDDEN" }
  );

  assert.equal(f.getIds().length, 4);
  assert.equal(f.events.includes("delete-one"), false);
  assert.equal(f.events.includes("revalidate"), false);
});

// 4. Comment không tồn tại.
test("Admin deletion returns NOT_FOUND for missing comment", async () => {
  const f = makeFixture();

  await assert.rejects(
    f.service.deleteCommentByAdmin(
      ADMIN,
      "400000000000000000000099"
    ),
    { status: 404, code: "NOT_FOUND" }
  );

  assert.equal(f.getIds().length, 4);
});

// 5. Xóa lần hai phải trả NOT_FOUND.
test("Repeated admin comment deletion returns NOT_FOUND", async () => {
  const f = makeFixture();

  await f.service.deleteCommentByAdmin(ADMIN, REPLY_1);

  await assert.rejects(
    f.service.deleteCommentByAdmin(ADMIN, REPLY_1),
    { status: 404, code: "NOT_FOUND" }
  );

  assert.equal(
    f.events.filter((event) => event === "revalidate").length,
    1
  );
});

// 6. Cascade thất bại phải rollback.
test("Admin cascade failure restores root and replies", async () => {
  const f = makeFixture({ failCascade: true });

  await assert.rejects(
    f.service.deleteCommentByAdmin(ADMIN, ROOT),
    /Cascade failed/
  );

  assert.deepEqual(f.getIds(), [
    ROOT,
    REPLY_1,
    REPLY_2,
    OTHER_ROOT,
  ]);

  assert.ok(f.events.includes("rollback"));
  assert.equal(f.events.includes("revalidate"), false);
});

// 7. Xóa root thất bại thì không được xóa replies.
test("Admin skips cascade when selected deletion fails", async () => {
  const f = makeFixture({ failSelectedDelete: true });

  await assert.rejects(
    f.service.deleteCommentByAdmin(ADMIN, ROOT),
    { status: 404, code: "NOT_FOUND" }
  );

  assert.equal(f.getIds().length, 4);
  assert.equal(f.events.includes("delete-many"), false);
  assert.equal(f.events.includes("revalidate"), false);
});

// 8. Kiểm tra ID đầu vào.
test("Admin deletion rejects invalid actor or comment ID", async () => {
  const f = makeFixture();

  await assert.rejects(
    f.service.deleteCommentByAdmin("invalid", ROOT),
    { status: 401, code: "UNAUTHORIZED" }
  );

  await assert.rejects(
    f.service.deleteCommentByAdmin(ADMIN, "invalid"),
    { status: 400, code: "VALIDATION_ERROR" }
  );

  assert.equal(f.events.length, 0);
});

// 9. Revalidation thất bại không khôi phục comment đã xóa.
test("Admin deletion preserves commit on revalidation failure", async () => {
  const f = makeFixture({ failRevalidation: true });

  const result = await f.service.deleteCommentByAdmin(
    ADMIN,
    REPLY_1
  );

  assert.equal(result.deleted, true);
  assert.equal(f.getIds().includes(REPLY_1), false);
  assert.ok(f.events.includes("commit"));
});

// 10. MongoDB chưa kết nối.
test("Admin deletion rejects disconnected database", async () => {
  const f = makeFixture({ connected: false });

  await assert.rejects(
    f.service.deleteCommentByAdmin(ADMIN, ROOT),
    /MongoDB connection is not ready/
  );

  assert.equal(f.events.length, 0);
});