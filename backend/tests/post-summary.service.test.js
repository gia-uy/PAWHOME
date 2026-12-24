import test from "node:test";
import assert from "node:assert/strict";

import {
  createPostSummaryService,
} from "../src/services/post.service.js";

const POST_ID = "300000000000000000000001";
const OWNER = "100000000000000000000001";

function makeFixture({
  record = {},
  missing = false,
  failure = false,
} = {}) {
  const calls = [];

  const row = {
    _id: POST_ID,
    authorId: OWNER,
    type: "lost",
    title: "Tìm bé mèo Mướp",
    status: "active",
    isHidden: false,
    deletedAt: null,

    _cover: [{
      url: "https://example.com/pet.jpg",
    }],

    description: "Không thuộc PostSummary",
    imageIds: [
      "400000000000000000000001",
    ],

    ...record,
  };

  const PostModel = {
    db: {
      readyState: 1,
    },

    aggregate(pipeline) {
      calls.push({
        method: "aggregate",
        pipeline,
      });

      assert.equal(
        String(pipeline[0].$match._id),
        POST_ID
      );

      // Không loại bài hidden/deleted ở service nội bộ
      assert.deepEqual(
        Object.keys(pipeline[0].$match),
        ["_id"]
      );

      return {
        session(value) {
          calls.push({
            method: "session",
            value,
          });

          return this;
        },

        async exec() {
          if (failure) {
            throw new Error("Query failed");
          }

          return missing ? [] : [row];
        },
      };
    },
  };

  return {
    service: createPostSummaryService({
      PostModel,
    }),

    calls,
    PostModel,
  };
}

// 1. Đúng cấu trúc PostSummary
test("Tra dung PostSummary theo hop dong", async () => {
  const { service } = makeFixture();

  assert.deepEqual(
    await service.getPostSummary(POST_ID),
    {
      _id: POST_ID,
      authorId: OWNER,
      type: "lost",
      title: "Tìm bé mèo Mướp",
      coverUrl: "https://example.com/pet.jpg",
      status: "active",
      isHidden: false,
      deletedAt: null,
    }
  );
});

// 2. Bài hoàn thành
test("PostSummary cua bai completed", async () => {
  const { service } = makeFixture({
    record: {
      status: "completed",
    },
  });

  const result =
    await service.getPostSummary(POST_ID);

  assert.equal(result.status, "completed");
});

// 3. Bài bị ẩn
test("PostSummary giu trang thai hidden", async () => {
  const { service } = makeFixture({
    record: {
      isHidden: true,
    },
  });

  const result =
    await service.getPostSummary(POST_ID);

  assert.equal(result.isHidden, true);
});

// 4. Bài đã xóa mềm
test("PostSummary giu deletedAt", async () => {
  const deletedAt = new Date(
    "2026-12-19T12:00:00.000Z"
  );

  const { service } = makeFixture({
    record: { deletedAt },
  });

  const result =
    await service.getPostSummary(POST_ID);

  assert.equal(
    result.deletedAt,
    deletedAt.toISOString()
  );
});

// 5. Không có ảnh bìa khả dụng
test("Khong co anh bia tra coverUrl null", async () => {
  const { service } = makeFixture({
    record: {
      _cover: [],
    },
  });

  const result =
    await service.getPostSummary(POST_ID);

  assert.equal(result.coverUrl, null);
});

// 6. Không tìm thấy bài
test("Bai khong ton tai tra ve null", async () => {
  const { service } = makeFixture({
    missing: true,
  });

  assert.equal(
    await service.getPostSummary(POST_ID),
    null
  );
});

// 7. ID không hợp lệ
test("ID sai khong truy van MongoDB", async () => {
  const { service, calls } = makeFixture();

  for (const id of [
    null,
    undefined,
    "",
    "invalid",
    123,
  ]) {
    assert.equal(
      await service.getPostSummary(id),
      null
    );
  }

  assert.deepEqual(calls, []);
});

// 8. Hỗ trợ session
test("Truyen session cho truy van", async () => {
  const { service, calls } = makeFixture();

  const session = {};

  await service.getPostSummary(
    POST_ID,
    { session }
  );

  assert.equal(
    calls[1].method,
    "session"
  );

  assert.equal(
    calls[1].value,
    session
  );
});

// 9. MongoDB chưa kết nối
test("MongoDB chua ket noi", async () => {
  const {
    service,
    PostModel,
  } = makeFixture();

  PostModel.db.readyState = 0;

  await assert.rejects(
    () => service.getPostSummary(POST_ID),
    /MongoDB connection is not ready/
  );
});

// 10. Lỗi truy vấn
test("Chuyen loi truy van ve caller", async () => {
  const { service } = makeFixture({
    failure: true,
  });

  await assert.rejects(
    () => service.getPostSummary(POST_ID),
    /Query failed/
  );
});