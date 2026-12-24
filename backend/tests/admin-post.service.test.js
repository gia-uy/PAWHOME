import test from "node:test";
import assert from "node:assert/strict";

import {
  validateAdminPostListQuery,
  validateAdminPostVisibility,
} from "../src/validators/post.validator.js";

import {
  buildAdminPostFilter,
  createAdminPostReadService,
} from "../src/services/admin-post.service.js";

const POST_ID = "300000000000000000000001";
const OWNER_ID = "100000000000000000000001";
const IMAGE_ID = "400000000000000000000001";

const row = {
  _id: POST_ID,
  authorId: OWNER_ID,
  type: "lost",
  title: "Tìm mèo Mướp",
  species: "cat",
  gender: "unknown",
  colors: ["white"],
  description: "Tìm thú cưng thất lạc.",
  city: "79",
  area: "26734",
  imageIds: [IMAGE_ID],
  status: "active",
  isHidden: true,
  deletedAt: null,
  createdAt: new Date("2026-12-13T00:00:00Z"),
  updatedAt: new Date("2026-12-13T00:00:00Z"),

  _author: [{
    _id: OWNER_ID,
    name: "Ngọc Anh",
    email: "fixture@example.com",
    passwordHash: "fixture-only",
  }],

  _images: [{
    _id: IMAGE_ID,
    url: "https://example.com/pet.jpg",
  }],

  _comments: [{ count: 3 }],
};

function makeFixture({
  items = [row],
  total = 1,
  connected = true,
  failure = false,
} = {}) {
  const calls = [];
  const sessions = [];

  const PostModel = {
    db: {
      readyState: connected ? 1 : 0,
    },

    aggregate(pipeline) {
      calls.push(pipeline);

      return {
        session(value) {
          sessions.push(value);
          return this;
        },

        async exec() {
          if (failure) {
            throw new Error("Query failed");
          }

          if (pipeline[1]?.$facet) {
            return [{
              items,
              metadata: total ? [{ total }] : [],
            }];
          }

          return items;
        },
      };
    },
  };

  return {
    calls,
    sessions,
    service: createAdminPostReadService({ PostModel }),
  };
}

// 1. Query mặc định.
test("Admin query defaults to all status and visibility", () => {
  assert.deepEqual(
    validateAdminPostListQuery().data,
    {
      status: "all",
      sort: "newest",
      page: 1,
      limit: 12,
      visibility: "all",
    }
  );
});

// 2. Chuẩn hóa query.
test("Admin query normalizes keyword and pagination", () => {
  const result = validateAdminPostListQuery({
    keyword: "  mèo  ",
    page: "2",
    limit: "20",
    type: "lost",
    status: "completed",
    visibility: "hidden",
  });

  assert.equal(result.valid, true);
  assert.equal(result.data.keyword, "mèo");
  assert.equal(result.data.page, 2);
  assert.equal(result.data.limit, 20);
  assert.equal(result.data.visibility, "hidden");
});

// 3. Query sai phải bị từ chối.
test("Admin query rejects invalid values and unknown fields", () => {
  for (const input of [
    { visibility: "deleted" },
    { status: "invalid" },
    { type: "invalid" },
    { page: "0" },
    { limit: "51" },
    { page: ["1", "2"] },
    { deletedAt: null },
    { role: "admin" },
  ]) {
    assert.equal(
      validateAdminPostListQuery(input).valid,
      false
    );
  }
});

// 4. Chỉ chấp nhận boolean cho visibility.
test("Admin visibility accepts only strict boolean payload", () => {
  assert.equal(
    validateAdminPostVisibility({ isHidden: true }).valid,
    true
  );

  assert.equal(
    validateAdminPostVisibility({ isHidden: false }).valid,
    true
  );

  for (const input of [
    {},
    null,
    { isHidden: "true" },
    { isHidden: 1 },
    { isHidden: true, title: "Changed title" },
  ]) {
    assert.equal(
      validateAdminPostVisibility(input).valid,
      false
    );
  }
});

// 5. Luôn loại bài đã xóa.
test("Admin filters exclude deleted and support hidden posts", () => {
  assert.deepEqual(
    buildAdminPostFilter(),
    { deletedAt: null }
  );

  assert.deepEqual(
    buildAdminPostFilter({ visibility: "hidden" }),
    { deletedAt: null, isHidden: true }
  );

  assert.deepEqual(
    buildAdminPostFilter({ visibility: "visible" }),
    { deletedAt: null, isHidden: false }
  );
});

// 6. Tìm kiếm tiếng Việt và escape regex.
test("Admin keyword supports Vietnamese and escapes regex", () => {
  const filter = buildAdminPostFilter({ keyword: "meo" });
  assert.ok(filter.$or[0].title.test("M\u00e8o"));

  const escaped = buildAdminPostFilter({ keyword: ".*" });
  assert.equal(escaped.$or[0].title.test("anything"), false);
});

// 7. Kiểm tra pipeline phân trang.
test("Admin list uses stable newest sort and pagination", async () => {
  const f = makeFixture({ total: 25 });

  const result = await f.service.listAdminPosts({
    page: 2,
    limit: 12,
    visibility: "hidden",
  });

  const pipeline = f.calls[0];

  assert.deepEqual(pipeline[0].$match, {
    deletedAt: null,
    isHidden: true,
  });

  const items = pipeline[1].$facet.items;

  assert.deepEqual(items[0], {
    $sort: { createdAt: -1, _id: -1 },
  });

  assert.deepEqual(items[1], { $skip: 12 });
  assert.deepEqual(items[2], { $limit: 12 });

  assert.equal(result.page, 2);
  assert.equal(result.limit, 12);
  assert.equal(result.total, 25);
  assert.equal(result.totalPages, 3);
});

// 8. DTO không làm lộ thông tin nhạy cảm.
test("Admin post DTO contains visibility but not user secrets", async () => {
  const f = makeFixture();

  const result = await f.service.listAdminPosts();
  const post = result.items[0];

  assert.equal(post.isHidden, true);
  assert.equal(post.deletedAt, null);
  assert.equal(post.commentCount, 3);
  assert.equal(post.images[0].imageId, IMAGE_ID);

  assert.equal(Object.hasOwn(post.author, "email"), false);
  assert.equal(Object.hasOwn(post.author, "passwordHash"), false);
  assert.equal(Object.hasOwn(post, "_author"), false);
});

// 9. Danh sách rỗng.
test("Empty admin list returns zero total pages", async () => {
  const f = makeFixture({ items: [], total: 0 });

  const result = await f.service.listAdminPosts();

  assert.deepEqual(result, {
    items: [],
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 0,
  });
});

// 10. Lấy DTO bài ẩn theo session.
test("Admin detail reads hidden post inside supplied session", async () => {
  const f = makeFixture();
  const session = { transaction: true };

  const post = await f.service.getAdminPostById(
    POST_ID,
    { session }
  );

  assert.equal(post.isHidden, true);
  assert.equal(f.sessions[0], session);
  assert.equal(f.calls[0][0].$match.deletedAt, null);
  assert.equal(
    Object.hasOwn(f.calls[0][0].$match, "isHidden"),
    false
  );
});

// 11. ID sai hoặc bài không tồn tại.
test("Admin detail returns null for invalid or missing post", async () => {
  const f = makeFixture({ items: [] });

  assert.equal(
    await f.service.getAdminPostById("invalid"),
    null
  );

  assert.equal(f.calls.length, 0);

  assert.equal(
    await f.service.getAdminPostById(POST_ID),
    null
  );
});

// 12. Không che giấu lỗi kết nối hoặc truy vấn.
test("Admin read propagates database failures", async () => {
  const disconnected = makeFixture({ connected: false });
  const failed = makeFixture({ failure: true });

  await assert.rejects(
    disconnected.service.listAdminPosts(),
    /MongoDB connection is not ready/
  );

  await assert.rejects(
    failed.service.listAdminPosts(),
    /Query failed/
  );
});