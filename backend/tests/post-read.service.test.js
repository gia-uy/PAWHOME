import test from "node:test";
import assert from "node:assert/strict";

import {
  buildPublicPostFilter,
  makeKeywordRegex,
  publicPostSort,
  publicPostJoinStages,
  toPublicPostDto,
} from "../src/services/post-read.helpers.js";

import {
  createPublicPostService,
} from "../src/services/post.service.js";

// Kiểm tra điều kiện công khai mặc định
test("Lọc bài đăng công khai", () => {
  assert.deepEqual(buildPublicPostFilter({}), {
    isHidden: false,
    deletedAt: null,
    status: "active",
  });
});

// Kiểm tra bộ lọc
test("Lọc theo loài, loại bài và khu vực", () => {
  assert.deepEqual(
    buildPublicPostFilter({
      species: "cat",
      type: "lost",
      city: "01",
      area: "00004",
      status: "all",
    }),
    {
      isHidden: false,
      deletedAt: null,
      species: "cat",
      type: "lost",
      city: "01",
      area: "00004",
    }
  );
});

// Kiểm tra bài đã hoàn thành
test("Lọc bài completed", () => {
  const filter = buildPublicPostFilter({
    status: "completed",
  });

  assert.equal(filter.status, "completed");
});

// Kiểm tra tìm kiếm
test("Tìm kiếm tiếng Việt", () => {
  assert.ok(makeKeywordRegex("muop").test("Mướp"));
  assert.ok(makeKeywordRegex("MEO").test("Mèo"));
  assert.ok(makeKeywordRegex("dac diem").test("Đặc điểm"));
});

// Không cho người dùng truyền regex tùy ý
test("Từ khóa chứa ký tự đặc biệt", () => {
  const regex = makeKeywordRegex(".*");

  assert.ok(regex.test("a.*b"));
  assert.ok(!regex.test("Mèo"));
});

// Kiểm tra sắp xếp
test("Sắp xếp bài đăng", () => {
  assert.deepEqual(publicPostSort("newest"), {
    createdAt: -1,
    _id: -1,
  });

  assert.deepEqual(publicPostSort("oldest"), {
    createdAt: 1,
    _id: 1,
  });
});

// Kiểm tra DTO
test("Post DTO không trả thông tin riêng tư", () => {
  const dto = toPublicPostDto({
    _id: "300000000000000000000001",
    authorId: "100000000000000000000001",

    _author: [
      {
        _id: "100000000000000000000001",
        name: "Ngọc Anh",
        email: "private@example.test",
        passwordHash: "private",
      },
    ],

    _avatar: [],

    type: "lost",
    title: "Tìm bé mèo Mướp",
    species: "cat",
    gender: "male",
    colors: ["yellow"],
    characteristics: "Có đốm trắng",
    description: "Bé bị thất lạc gần công viên",
    city: "01",
    area: "00004",

    eventDate: new Date("2026-12-12T00:00:00Z"),

    imageIds: ["200000000000000000000001"],

    _images: [
      {
        _id: "200000000000000000000001",
        url: "/images/pets/cat_01.jpg",
      },
    ],

    _comments: [{ count: 3 }],

    status: "active",
    isHidden: false,
    deletedAt: null,

    createdAt: new Date("2026-12-13T08:00:00Z"),
    updatedAt: new Date("2026-12-13T08:00:00Z"),
  });

  assert.equal(dto.author.name, "Ngọc Anh");
  assert.equal(dto.author.avatarUrl, null);

  assert.equal(dto.commentCount, 3);
  assert.equal(dto.eventDate, "2026-12-12");

  assert.equal("email" in dto.author, false);
  assert.equal("passwordHash" in dto.author, false);
  assert.equal("isHidden" in dto, false);
  assert.equal("deletedAt" in dto, false);
});

// Kiểm tra điều kiện truy vấn và phân trang
test("Post Service truy vấn đúng điều kiện", async () => {
  const calls = [];

  const MockPost = {
    db: { readyState: 1 },

    countDocuments(filter) {
      calls.push(["count", filter]);

      return {
        exec: async () => 15,
      };
    },

    aggregate(pipeline) {
      calls.push(["aggregate", pipeline]);

      return {
        exec: async () => [],
      };
    },
  };

  const service = createPublicPostService({
    PostModel: MockPost,
  });

  const result = await service.listPublicPosts({
    type: "lost",
    page: 2,
    limit: 5,
    status: "active",
    sort: "oldest",
  });

  assert.equal(result.total, 15);
  assert.equal(result.totalPages, 3);
  assert.equal(result.page, 2);

  const filter = calls[0][1];

  assert.equal(filter.isHidden, false);
  assert.equal(filter.deletedAt, null);
  assert.equal(filter.type, "lost");

  const pipeline = calls[1][1];

  assert.deepEqual(pipeline[1], {
    $sort: { createdAt: 1, _id: 1 },
  });

  assert.deepEqual(pipeline[2], { $skip: 5 });
  assert.deepEqual(pipeline[3], { $limit: 5 });
});

// Kiểm tra khi MongoDB chưa kết nối
test("MongoDB chưa kết nối", async () => {
  const service = createPublicPostService({
    PostModel: {
      db: { readyState: 0 },
    },
  });

  await assert.rejects(
    () => service.listPublicPosts({}),
    /connection is not ready/
  );
});

test("commentCount đếm mọi bình luận còn tồn tại của bài đăng", () => {
  const lookup = publicPostJoinStages().find(
    (stage) => stage.$lookup?.from === "comments",
  )?.$lookup;

  assert.ok(lookup);
  assert.deepEqual(lookup.let, { postId: "$_id" });
  assert.deepEqual(lookup.pipeline, [
    {
      $match: {
        $expr: { $eq: ["$postId", "$$postId"] },
      },
    },
    { $count: "count" },
  ]);
});
