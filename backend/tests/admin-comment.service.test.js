import test from "node:test";
import assert from "node:assert/strict";

import {
  validateAdminCommentListQuery,
} from "../src/validators/comment.validator.js";

import {
  buildAdminCommentFilter,
  createAdminCommentReadService,
} from "../src/services/admin-comment.service.js";

const POST_ID = "300000000000000000000001";
const AUTHOR_ID = "100000000000000000000001";
const ROOT_ID = "400000000000000000000001";
const REPLY_ID = "400000000000000000000002";

const root = {
  _id: ROOT_ID,
  postId: POST_ID,
  authorId: AUTHOR_ID,
  content: "Mong bé sớm về nhà",
  parentId: null,
  replyToUserId: null,
  _replyCount: 1,
  createdAt: new Date("2026-12-13T00:00:00Z"),
  updatedAt: new Date("2026-12-13T00:00:00Z"),

  _author: [{
    _id: AUTHOR_ID,
    name: "Fixture User",
    avatarUrl: null,
    passwordHash: "fixture-only",
    email: "fixture@example.com",
  }],
};

const reply = {
  ...root,
  _id: REPLY_ID,
  content: "Cảm ơn bạn",
  parentId: ROOT_ID,
  replyToUserId: AUTHOR_ID,

  _replyToUser: [{
    _id: AUTHOR_ID,
    name: "Fixture User",
    avatarUrl: null,
  }],
};

function makeFixture({
  items = [root, reply],
  total = 2,
  connected = true,
  failure = false,
} = {}) {
  const calls = [];

  const CommentModel = {
    db: {
      readyState: connected ? 1 : 0,
    },

    aggregate(pipeline) {
      calls.push(pipeline);

      return {
        async exec() {
          if (failure) {
            throw new Error("Query failed");
          }

          return [{
            items,
            metadata: total ? [{ total }] : [],
          }];
        },
      };
    },
  };

  return {
    calls,
    service: createAdminCommentReadService({
      CommentModel,
    }),
  };
}

// 1. Phân trang mặc định.
test("Admin comments use default pagination", () => {
  assert.deepEqual(
    validateAdminCommentListQuery().data,
    { page: 1, limit: 12 }
  );
});

// 2. Query hợp lệ được chuẩn hóa.
test("Admin comment query normalizes filters", () => {
  const result = validateAdminCommentListQuery({
    keyword: "  mèo  ",
    postId: POST_ID,
    authorId: AUTHOR_ID,
    page: "2",
    limit: "20",
  });

  assert.equal(result.valid, true);

  assert.deepEqual(result.data, {
    keyword: "mèo",
    postId: POST_ID,
    authorId: AUTHOR_ID,
    page: 2,
    limit: 20,
  });
});

// 3. Query sai hoặc chứa trường ngoài hợp đồng.
test("Admin comment query rejects invalid fields", () => {
  for (const input of [
    { postId: "invalid" },
    { authorId: "invalid" },
    { page: 0 },
    { limit: 51 },
    { keyword: "a".repeat(101) },
    { deletedAt: null },
    { role: "admin" },
    { postId: [POST_ID, POST_ID] },
    {
      page: Number.MAX_SAFE_INTEGER,
      limit: 50,
    },
  ]) {
    assert.equal(
      validateAdminCommentListQuery(input).valid,
      false
    );
  }
});

// 4. Không áp dụng điều kiện soft delete cho Comment.
test("Admin comments default filter includes all existing records", () => {
  assert.deepEqual(buildAdminCommentFilter(), {});
});

// 5. Tìm theo bài, người viết và nội dung.
test("Admin comment filter supports author, post and keyword", () => {
  const filter = buildAdminCommentFilter({
    postId: POST_ID,
    authorId: AUTHOR_ID,
    keyword: "meo",
  });

  assert.equal(String(filter.postId), POST_ID);
  assert.equal(String(filter.authorId), AUTHOR_ID);
  assert.ok(filter.content.test("M\u00e8o"));

  const escaped = buildAdminCommentFilter({
    keyword: ".*",
  });

  assert.equal(escaped.content.test("anything"), false);
});

// 6. Sắp xếp và phân trang ổn định.
test("Admin comments use newest sort and correct pagination", async () => {
  const f = makeFixture({ total: 25 });

  const data = await f.service.listAdminComments({
    page: 2,
    limit: 12,
    postId: POST_ID,
  });

  const pipeline = f.calls[0];

  assert.equal(
    String(pipeline[0].$match.postId),
    POST_ID
  );

  assert.deepEqual(
    pipeline[1].$facet.items.slice(0, 3),
    [
      { $sort: { createdAt: -1, _id: -1 } },
      { $skip: 12 },
      { $limit: 12 },
    ]
  );

  assert.equal(data.total, 25);
  assert.equal(data.totalPages, 3);
  assert.equal(data.page, 2);
});

// 7. Root và Reply trả đúng DTO.
test("Admin comments preserve root and reply DTO", async () => {
  const f = makeFixture();

  const { items } = await f.service.listAdminComments();

  assert.equal(items[0]._id, ROOT_ID);
  assert.equal(items[0].parentId, null);
  assert.equal(items[0].replyCount, 1);

  assert.equal(items[1]._id, REPLY_ID);
  assert.equal(items[1].parentId, ROOT_ID);
  assert.equal(items[1].replyCount, 0);
  assert.equal(items[1].replyToUser._id, AUTHOR_ID);
});

// 8. Không đưa dữ liệu nhạy cảm vào DTO.
test("Admin comment DTO excludes secrets and deletion metadata", async () => {
  const f = makeFixture();

  const { items } = await f.service.listAdminComments();

  for (const item of items) {
    assert.equal(
      Object.hasOwn(item.author, "passwordHash"),
      false
    );

    assert.equal(
      Object.hasOwn(item.author, "email"),
      false
    );

    assert.equal(Object.hasOwn(item, "deletedAt"), false);
    assert.equal(Object.hasOwn(item, "isDeleted"), false);
    assert.equal(Object.hasOwn(item, "_author"), false);
  }
});

// 9. Danh sách rỗng.
test("Admin comment empty list has zero total pages", async () => {
  const f = makeFixture({
    items: [],
    total: 0,
  });

  assert.deepEqual(
    await f.service.listAdminComments(),
    {
      items: [],
      page: 1,
      limit: 12,
      total: 0,
      totalPages: 0,
    }
  );
});

// 10. Không che giấu lỗi database.
test("Admin comment service propagates database failures", async () => {
  const disconnected = makeFixture({
    connected: false,
  });

  const failed = makeFixture({
    failure: true,
  });

  await assert.rejects(
    disconnected.service.listAdminComments(),
    /MongoDB connection is not ready/
  );

  await assert.rejects(
    failed.service.listAdminComments(),
    /Query failed/
  );
});