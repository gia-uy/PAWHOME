import test from "node:test";
import assert from "node:assert/strict";

import {
  createAdminPostMutationService,
} from "../src/services/post.service.js";

const POST_ID = "300000000000000000000001";
const ADMIN_ID = "100000000000000000000002";
const OWNER_ID = "100000000000000000000001";
const DELETED_AT = "2026-12-21T12:00:00.000Z";

function makeFixture({
  admin = true,
  missing = false,
  connected = true,
  failSummaryAfterWrite = false,
  failRevalidation = false,
  initial = {},
} = {}) {
  const events = [];
  const sessions = [];
  const internalSession = { name: "internal" };

  let record = missing ? null : {
    _id: POST_ID,
    authorId: OWNER_ID,
    type: "lost",
    title: "Tìm bé mèo Mướp",
    coverUrl: null,
    status: "active",
    isHidden: false,
    deletedAt: null,
    ...initial,
  };

  let writes = 0;

  const PostModel = {
    db: {
      readyState: connected ? 1 : 0,
    },

    findOneAndUpdate(filter, update, options) {
      assert.equal(String(filter._id), POST_ID);
      assert.equal(filter.deletedAt, null);
      assert.equal(options.runValidators, true);

      sessions.push(options.session);

      return {
        async exec() {
          if (!record || record.deletedAt !== null) {
            return null;
          }

          writes++;
          events.push("write");

          Object.assign(record, update.$set);

          if (record.deletedAt instanceof Date) {
            record.deletedAt = record.deletedAt.toISOString();
          }

          return { ...record };
        },
      };
    },
  };

  const UserModel = {
    findOne(filter) {
      assert.equal(String(filter._id), ADMIN_ID);
      assert.equal(filter.role, "admin");
      assert.equal(filter.isLocked, false);
      assert.equal(filter.isEmailVerified, true);
      assert.equal(filter.deletedAt, null);

      return {
        select() {
          return this;
        },

        session(value) {
          sessions.push(value);
          return this;
        },

        async exec() {
          events.push("check-admin");
          return admin ? { _id: ADMIN_ID } : null;
        },
      };
    },
  };

  const service = createAdminPostMutationService({
    PostModel,
    UserModel,

    async getSummary(postId, { session }) {
      assert.equal(postId, POST_ID);
      sessions.push(session);

      if (failSummaryAfterWrite && writes > 0) {
        throw new Error("Summary query failed");
      }

      return record ? { ...record } : null;
    },

    async runTransaction(work) {
      events.push("begin");
      const snapshot = record ? { ...record } : null;

      try {
        const result = await work(internalSession);
        events.push("commit");
        return result;
      } catch (error) {
        record = snapshot;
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

    now: () => new Date(DELETED_AT),
  });

  return {
    service,
    events,
    sessions,
    getRecord: () => record,
    getWrites: () => writes,
  };
}

function visibility(service, isHidden, extra = {}) {
  return service.setPostVisibility({
    postId: POST_ID,
    actorId: ADMIN_ID,
    isHidden,
    ...extra,
  });
}

function remove(service, extra = {}) {
  return service.deletePostByAdmin({
    postId: POST_ID,
    actorId: ADMIN_ID,
    ...extra,
  });
}

// 1. Ẩn bài và revalidation sau commit.
test("Admin hides post and revalidates after commit", async () => {
  const f = makeFixture();

  const result = await visibility(f.service, true);

  assert.equal(result.isHidden, true);
  assert.equal(result.status, "active");
  assert.equal(result.deletedAt, null);

  assert.deepEqual(f.events, [
    "begin",
    "check-admin",
    "write",
    "commit",
    "revalidate",
  ]);
});

// 2. Hiện lại bài.
test("Admin restores hidden post visibility", async () => {
  const f = makeFixture({
    initial: { isHidden: true, status: "completed" },
  });

  const result = await visibility(f.service, false);

  assert.equal(result.isHidden, false);
  assert.equal(result.status, "completed");
  assert.equal(f.getWrites(), 1);
});

// 3. Ẩn lại bài đã ẩn.
test("Visibility update is idempotent", async () => {
  const f = makeFixture({
    initial: { isHidden: true },
  });

  const result = await visibility(f.service, true);

  assert.equal(result.isHidden, true);
  assert.equal(f.getWrites(), 0);
  assert.equal(f.events.includes("revalidate"), false);
});

// 4. Xóa mềm bài.
test("Admin soft deletes post", async () => {
  const f = makeFixture();

  const result = await remove(f.service);

  assert.equal(result.deletedAt, DELETED_AT);
  assert.equal(result.authorId, OWNER_ID);
  assert.equal(result.status, "active");
  assert.equal(f.getWrites(), 1);
  assert.ok(f.events.includes("revalidate"));
});

// 5. Xóa lại không thay đổi deletedAt.
test("Repeated admin deletion is idempotent", async () => {
  const f = makeFixture();

  const first = await remove(f.service);
  const second = await remove(f.service);

  assert.deepEqual(second, first);
  assert.equal(f.getWrites(), 1);

  assert.equal(
    f.events.filter((e) => e === "revalidate").length,
    1
  );
});

// 6. Người không phải Admin không được thao tác.
test("Non-admin cannot hide or delete posts", async () => {
  const f = makeFixture({ admin: false });

  await assert.rejects(
    visibility(f.service, true),
    { status: 403, code: "FORBIDDEN" }
  );

  await assert.rejects(
    remove(f.service),
    { status: 403, code: "FORBIDDEN" }
  );

  assert.equal(f.getWrites(), 0);
  assert.equal(f.events.includes("revalidate"), false);
});

// 7. Từ chối dữ liệu không hợp lệ.
test("Invalid post ID or visibility is rejected", async () => {
  const f = makeFixture();

  await assert.rejects(
    visibility(f.service, "true"),
    { status: 400, code: "VALIDATION_ERROR" }
  );

  await assert.rejects(
    remove(f.service, { postId: "invalid" }),
    { status: 400, code: "VALIDATION_ERROR" }
  );

  assert.equal(f.getWrites(), 0);
  assert.equal(f.events.length, 0);
});

// 8. Không tìm thấy bài.
test("Missing post returns NOT_FOUND", async () => {
  const f = makeFixture({ missing: true });

  await assert.rejects(
    visibility(f.service, true),
    { status: 404, code: "NOT_FOUND" }
  );

  await assert.rejects(
    remove(f.service),
    { status: 404, code: "NOT_FOUND" }
  );

  assert.equal(f.getWrites(), 0);
});

// 9. Không hiện lại bài đã xóa.
test("Deleted post cannot be restored by visibility", async () => {
  const f = makeFixture({
    initial: { deletedAt: DELETED_AT, isHidden: true },
  });

  await assert.rejects(
    visibility(f.service, false),
    { status: 404, code: "NOT_FOUND" }
  );

  assert.equal(f.getWrites(), 0);
});

// 10. Session ngoài từ Reports Service.
test("External session does not commit or revalidate early", async () => {
  const f = makeFixture();
  const session = { name: "report-transaction" };

  await visibility(f.service, true, { session });
  await remove(f.service, { session });

  assert.deepEqual(f.events, [
    "check-admin",
    "write",
    "check-admin",
    "write",
  ]);

  assert.ok(f.sessions.length > 0);
  assert.ok(f.sessions.every((item) => item === session));
});

// 11. Lỗi sau khi ghi phải rollback.
test("Mutation failure rolls back without revalidation", async () => {
  const f = makeFixture({
    failSummaryAfterWrite: true,
  });

  await assert.rejects(
    visibility(f.service, true),
    /Summary query failed/
  );

  assert.equal(f.getRecord().isHidden, false);
  assert.ok(f.events.includes("rollback"));
  assert.equal(f.events.includes("revalidate"), false);
});

// 12. Revalidation lỗi không hủy kết quả đã commit.
test("Revalidation failure preserves committed result", async () => {
  const f = makeFixture({
    failRevalidation: true,
  });

  const result = await visibility(f.service, true);

  assert.equal(result.isHidden, true);
  assert.equal(f.getRecord().isHidden, true);
  assert.ok(f.events.includes("commit"));
});

// 13. MongoDB chưa kết nối.
test("Disconnected database rejects mutation", async () => {
  const f = makeFixture({ connected: false });

  await assert.rejects(
    visibility(f.service, true),
    /MongoDB connection is not ready/
  );

  assert.equal(f.getWrites(), 0);
});