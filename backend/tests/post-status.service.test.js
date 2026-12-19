import test from "node:test";
import assert from "node:assert/strict";

import {
  createPostMutationService,
} from "../src/services/post.service.js";

const OWNER = "100000000000000000000001";
const OTHER = "100000000000000000000002";
const POST_ID = "300000000000000000000001";
const MISSING = "300000000000000000000002";
const IMAGE_ID = "400000000000000000000001";

class FixtureAppError extends Error {
  constructor(status, code, message, errors = []) {
    super(message);
    this.status = status;
    this.code = code;
    this.errors = errors;
  }
}

function makeFixture({
  type = "lost",
  status = "active",
  hidden = false,
  deleted = false,
  failure = null,
} = {}) {
  const calls = [];
  const session = {};

  const record = {
    _id: POST_ID,
    authorId: OWNER,
    type,
    title: "Bài đăng kiểm thử PawHome",
    petName: "Mướp",
    species: "cat",
    customSpecies: null,
    breed: "Mèo ta",
    gender: "male",
    ageMonths: 24,
    colors: ["yellow", "white"],
    characteristics: "Đeo vòng cổ đỏ",
    description: "Nội dung bài đăng kiểm thử.",
    city: "01",
    area: "00004",

    eventDate:
      type === "adoption"
        ? null
        : new Date("2026-12-01"),

    healthCondition:
      type === "adoption" ? "Khỏe mạnh" : null,

    adoptionCondition: null,
    imageIds: [IMAGE_ID],
    status,
    isHidden: hidden,
    deletedAt: deleted
      ? new Date("2026-12-02")
      : null,

    createdAt: new Date("2026-12-01"),
    updatedAt: new Date("2026-12-01"),
  };

  function matches(filter) {
    return Object.entries(filter).every(
      ([key, value]) => {
        if (value === null) {
          return record[key] === null;
        }

        return String(record[key]) === String(value);
      }
    );
  }

  const PostModel = {
    db: {
      readyState: 1,
    },

    findOneAndUpdate(filter, update, options) {
      assert.equal(options.session, session);
      assert.equal(options.new, true);
      assert.equal(options.runValidators, true);

      assert.deepEqual(
        Object.keys(update.$set),
        ["status"]
      );

      return {
        async exec() {
          calls.push("update");

          if (!matches(filter)) {
            return null;
          }

          Object.assign(record, update.$set);

          if (failure === "update") {
            throw new Error("Update failed");
          }

          return record;
        },
      };
    },

    exists(filter) {
      return {
        session(value) {
          assert.equal(value, session);

          return {
            async exec() {
              calls.push("exists");

              return matches(filter);
            },
          };
        },
      };
    },

    aggregate(pipeline) {
      return {
        session(value) {
          assert.equal(value, session);

          return {
            async exec() {
              calls.push("dto");

              if (failure === "dto") {
                throw new Error("DTO failed");
              }

              if (!matches(pipeline[0].$match)) {
                return [];
              }

              return [{
                ...record,

                _author: [{
                  _id: OWNER,
                  name: "Fixture User",
                }],

                _avatar: [],

                _images: [{
                  _id: IMAGE_ID,
                  url: "https://example.com/pet.jpg",
                }],

                _comments: [{
                  count: 3,
                }],
              }];
            },
          };
        },
      };
    },
  };

  const service = createPostMutationService({
    PostModel,
    AppError: FixtureAppError,

    async runTransaction(work) {
      const snapshot = { ...record };

      calls.push("begin");

      try {
        const result = await work(session);

        if (failure === "commit") {
          throw new Error("Commit failed");
        }

        calls.push("commit");

        return result;
      } catch (error) {
        Object.assign(record, snapshot);

        calls.push("rollback");

        throw error;
      }
    },

    async revalidate() {
      calls.push("revalidate");

      if (failure === "revalidate") {
        throw new Error("Revalidation failed");
      }

      return true;
    },
  });

  return {
    service,
    record,
    calls,
    PostModel,
  };
}

// 1. Hoàn thành cả ba loại bài
test("Chu bai hoan thanh ca ba loai bai", async () => {
  for (const type of ["lost", "found", "adoption"]) {
    const { service, record, calls } =
      makeFixture({ type });

    const result = await service.updatePostStatus(
      OWNER,
      POST_ID,
      { status: "completed" }
    );

    assert.equal(result.status, "completed");
    assert.equal(record.status, "completed");
    assert.equal(result.type, type);
    assert.equal(result.authorId, OWNER);
    assert.equal(result.title, record.title);
    assert.equal(result.isHidden, false);
    assert.equal(result.deletedAt, null);
    assert.equal(result.commentCount, 3);
    assert.equal(result.images[0].imageId, IMAGE_ID);

    assert.deepEqual(calls, [
      "begin",
      "update",
      "dto",
      "commit",
      "revalidate",
    ]);
  }
});

// 2. Mở lại bài đã hoàn thành
test("Chu bai mo lai bai da hoan thanh", async () => {
  const { service, record } = makeFixture({
    status: "completed",
  });

  const result = await service.updatePostStatus(
    OWNER,
    POST_ID,
    { status: "active" }
  );

  assert.equal(result.status, "active");
  assert.equal(record.status, "active");
});

// 3. Giữ nguyên trạng thái ẩn
test("Cap nhat status khong tu bo an bai", async () => {
  const { service, record } = makeFixture({
    hidden: true,
  });

  const result = await service.updatePostStatus(
    OWNER,
    POST_ID,
    { status: "completed" }
  );

  assert.equal(result.status, "completed");
  assert.equal(result.isHidden, true);
  assert.equal(record.isHidden, true);
});

// 4. Gửi lại trạng thái hiện tại
test("Gui lai cung trang thai van thanh cong", async () => {
  const { service, record } = makeFixture();

  const result = await service.updatePostStatus(
    OWNER,
    POST_ID,
    { status: "active" }
  );

  assert.equal(result.status, "active");
  assert.equal(record.status, "active");
});

// 5. Người khác không có quyền
test("Khong duoc cap nhat bai nguoi khac", async () => {
  const { service, record, calls } = makeFixture();

  await assert.rejects(
    () => service.updatePostStatus(
      OTHER,
      POST_ID,
      { status: "completed" }
    ),
    {
      status: 403,
      code: "FORBIDDEN",
    }
  );

  assert.equal(record.status, "active");
  assert.equal(calls.includes("revalidate"), false);
});

// 6. Bài đã bị xóa
test("Bai da xoa tra ve 404", async () => {
  const { service, calls } = makeFixture({
    deleted: true,
  });

  await assert.rejects(
    () => service.updatePostStatus(
      OWNER,
      POST_ID,
      { status: "completed" }
    ),
    {
      status: 404,
      code: "NOT_FOUND",
    }
  );

  assert.equal(calls.includes("revalidate"), false);
});

// 7. Bài không tồn tại
test("Bai khong ton tai tra ve 404", async () => {
  const { service, calls } = makeFixture();

  await assert.rejects(
    () => service.updatePostStatus(
      OWNER,
      MISSING,
      { status: "completed" }
    ),
    {
      status: 404,
      code: "NOT_FOUND",
    }
  );

  assert.equal(calls.includes("revalidate"), false);
});

// 8. ID không hợp lệ
test("ID khong hop le tra ve 400", async () => {
  const { service, calls } = makeFixture();

  for (const [ownerId, postId] of [
    [OWNER, "invalid"],
    ["invalid", POST_ID],
  ]) {
    await assert.rejects(
      () => service.updatePostStatus(
        ownerId,
        postId,
        { status: "completed" }
      ),
      {
        status: 400,
        code: "VALIDATION_ERROR",
      }
    );
  }

  assert.deepEqual(calls, []);
});

// 9. Request không hợp lệ
test("Body khong hop le tra ve 400", async () => {
  const { service, record, calls } = makeFixture();

  for (const body of [
    {},
    { status: "pending" },
    { status: "completed", isHidden: false },
    null,
  ]) {
    await assert.rejects(
      () => service.updatePostStatus(
        OWNER,
        POST_ID,
        body
      ),
      {
        status: 400,
        code: "VALIDATION_ERROR",
      }
    );
  }

  assert.equal(record.status, "active");
  assert.deepEqual(calls, []);
});

// 10. Transaction thất bại phải rollback
test("Transaction that bai phai rollback", async () => {
  for (const failure of ["update", "dto", "commit"]) {
    const { service, record, calls } =
      makeFixture({ failure });

    await assert.rejects(
      () => service.updatePostStatus(
        OWNER,
        POST_ID,
        { status: "completed" }
      )
    );

    assert.equal(record.status, "active");
    assert.ok(calls.includes("rollback"));
    assert.equal(calls.includes("commit"), false);
    assert.equal(calls.includes("revalidate"), false);
  }
});

// 11. Revalidation lỗi không hủy kết quả
test("Revalidation loi van giu ket qua cap nhat", async () => {
  const { service, record, calls } = makeFixture({
    failure: "revalidate",
  });

  const result = await service.updatePostStatus(
    OWNER,
    POST_ID,
    { status: "completed" }
  );

  assert.equal(result.status, "completed");
  assert.equal(record.status, "completed");
  assert.ok(calls.includes("commit"));
  assert.ok(calls.includes("revalidate"));
});

// 12. MongoDB chưa kết nối
test("MongoDB chua ket noi", async () => {
  const { service, PostModel, calls } = makeFixture();

  PostModel.db.readyState = 0;

  await assert.rejects(
    () => service.updatePostStatus(
      OWNER,
      POST_ID,
      { status: "completed" }
    ),
    /MongoDB connection is not ready/
  );

  assert.deepEqual(calls, []);
});