import test from "node:test";
import assert from "node:assert/strict";

import {
  createPostMutationService,
} from "../src/services/post.service.js";

// ID dùng riêng cho kiểm thử
const OWNER = "100000000000000000000001";
const OTHER = "100000000000000000000002";

const ACTIVE_POST = "300000000000000000000001";
const HIDDEN_POST = "300000000000000000000002";
const DELETED_POST = "300000000000000000000003";
const OTHER_POST = "300000000000000000000004";
const MISSING_POST = "300000000000000000000005";

// AppError giả lập, chỉ sử dụng trong test
class FixtureAppError extends Error {
  constructor(status, code, message, errors = []) {
    super(message);

    this.status = status;
    this.code = code;
    this.errors = errors;
  }
}

// Tạo dữ liệu kiểm thử độc lập
function makeFixture({
  revalidateResult = true,
  revalidateThrows = false,
} = {}) {
  const records = [
    {
      _id: ACTIVE_POST,
      authorId: OWNER,
      status: "active",
      isHidden: false,
      deletedAt: null,
    },
    {
      _id: HIDDEN_POST,
      authorId: OWNER,
      status: "active",
      isHidden: true,
      deletedAt: null,
    },
    {
      _id: DELETED_POST,
      authorId: OWNER,
      status: "active",
      isHidden: false,
      deletedAt: new Date("2026-12-01"),
    },
    {
      _id: OTHER_POST,
      authorId: OTHER,
      status: "active",
      isHidden: false,
      deletedAt: null,
    },
  ];

  const calls = {
    update: 0,
    revalidate: 0,
  };

  function matches(record, filter) {
    return Object.entries(filter).every(([key, value]) => {
      if (value === null) {
        return record[key] === null;
      }

      return String(record[key]) === String(value);
    });
  }

  const PostModel = {
    db: {
      readyState: 1,
    },

    findOneAndUpdate(filter, update) {
      return {
        async exec() {
          calls.update++;

          const record = records.find((item) =>
            matches(item, filter)
          );

          if (!record) {
            return null;
          }

          Object.assign(record, update.$set);

          return record;
        },
      };
    },

    exists(filter) {
      return {
        async exec() {
          return records.some((item) =>
            matches(item, filter)
          );
        },
      };
    },
  };

  const service = createPostMutationService({
    PostModel,
    AppError: FixtureAppError,

    revalidate: async () => {
      calls.revalidate++;

      if (revalidateThrows) {
        throw new Error("Fixture revalidation error");
      }

      return revalidateResult;
    },
  });

  return {
    service,
    records,
    calls,
    PostModel,
  };
}

// 1. Chủ bài đăng được phép xóa mềm
test("Chu bai xoa mem thanh cong", async () => {
  const { service, records, calls } = makeFixture();

  const result = await service.deletePost(
    OWNER,
    ACTIVE_POST
  );

  assert.deepEqual(result, {
    postId: ACTIVE_POST,
    deleted: true,
  });

  assert.ok(records[0].deletedAt instanceof Date);
  assert.equal(records.length, 4);
  assert.equal(records[0].status, "active");
  assert.equal(calls.revalidate, 1);
});

// 2. Chủ bài được xóa bài đang bị ẩn
test("Chu bai duoc xoa bai bi an", async () => {
  const { service, records } = makeFixture();

  await service.deletePost(OWNER, HIDDEN_POST);

  assert.equal(records[1].isHidden, true);
  assert.ok(records[1].deletedAt instanceof Date);
});

// 3. Không được xóa bài người khác
test("Khong duoc xoa bai nguoi khac", async () => {
  const { service, records, calls } = makeFixture();

  await assert.rejects(
    () => service.deletePost(OWNER, OTHER_POST),
    {
      status: 403,
      code: "FORBIDDEN",
    }
  );

  assert.equal(records[3].deletedAt, null);
  assert.equal(calls.revalidate, 0);
});

// 4. Không được xóa lại bài đã xóa
test("Bai da xoa tra ve 404", async () => {
  const { service, records, calls } = makeFixture();

  const originalDeletedAt = records[2].deletedAt;

  await assert.rejects(
    () => service.deletePost(OWNER, DELETED_POST),
    {
      status: 404,
      code: "NOT_FOUND",
    }
  );

  assert.equal(records[2].deletedAt, originalDeletedAt);
  assert.equal(calls.revalidate, 0);
});

// 5. Bài đăng không tồn tại
test("Bai khong ton tai tra ve 404", async () => {
  const { service, calls } = makeFixture();

  await assert.rejects(
    () => service.deletePost(OWNER, MISSING_POST),
    {
      status: 404,
      code: "NOT_FOUND",
    }
  );

  assert.equal(calls.revalidate, 0);
});

// 6. ID không hợp lệ
test("ID bai dang khong hop le", async () => {
  const { service, calls } = makeFixture();

  await assert.rejects(
    () => service.deletePost(OWNER, "invalid-id"),
    {
      status: 400,
      code: "VALIDATION_ERROR",
    }
  );

  assert.equal(calls.update, 0);
  assert.equal(calls.revalidate, 0);
});

// 7. Revalidation thất bại vẫn giữ kết quả xóa
test("Revalidation that bai khong huy ket qua xoa", async () => {
  const { service, records, calls } = makeFixture({
    revalidateResult: false,
  });

  const result = await service.deletePost(
    OWNER,
    ACTIVE_POST
  );

  assert.equal(result.deleted, true);
  assert.ok(records[0].deletedAt instanceof Date);
  assert.equal(calls.revalidate, 1);
});

// 8. Revalidation phát sinh exception
test("Revalidation exception khong lam mat ket qua xoa", async () => {
  const { service, records } = makeFixture({
    revalidateThrows: true,
  });

  const result = await service.deletePost(
    OWNER,
    ACTIVE_POST
  );

  assert.equal(result.deleted, true);
  assert.ok(records[0].deletedAt instanceof Date);
});

// 9. MongoDB chưa kết nối
test("MongoDB chua ket noi", async () => {
  const { service, PostModel, calls } = makeFixture();

  PostModel.db.readyState = 0;

  await assert.rejects(
    () => service.deletePost(OWNER, ACTIVE_POST),
    /MongoDB connection is not ready/
  );

  assert.equal(calls.update, 0);
  assert.equal(calls.revalidate, 0);
});