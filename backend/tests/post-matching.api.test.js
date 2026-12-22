import test, {
  before,
  beforeEach,
  after,
} from "node:test";

import assert from "node:assert/strict";
import express from "express";

import {
  createPostRouter,
} from "../src/routes/post.routes.js";

const SOURCE_ID = "300000000000000000000001";
const MATCH_ID = "300000000000000000000002";
const EMPTY_ID = "300000000000000000000003";
const ADOPTION_ID = "300000000000000000000004";
const MISSING_ID = "300000000000000000000005";
const HIDDEN_ID = "300000000000000000000006";
const DELETED_ID = "300000000000000000000007";
const ERROR_ID = "300000000000000000000008";

const OWNER = "100000000000000000000001";
const IMAGE_ID = "400000000000000000000001";

let server;
let baseUrl;
let authCalls = 0;

const matchingCalls = [];
const detailCalls = [];

// Public Post DTO giả lập
function makeDto(id, type) {
  return {
    _id: id,
    authorId: OWNER,

    author: {
      _id: OWNER,
      name: "Fixture User",
      avatarUrl: null,
    },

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
    description: "Nội dung kiểm thử PawHome",

    city: "01",
    area: "00004",

    eventDate:
      type === "lost"
        ? "2026-10-01"
        : "2026-10-08",

    healthCondition: null,
    adoptionCondition: null,

    images: [{
      imageId: IMAGE_ID,
      url: "https://example.com/pet.jpg",
    }],

    status: "active",
    commentCount: 3,

    createdAt: "2026-10-10T00:00:00.000Z",
    updatedAt: "2026-10-10T00:00:00.000Z",
  };
}

// Khởi động Express riêng cho kiểm thử
before(async () => {
  const app = express();

  app.use(
    "/api/posts",
    createPostRouter({
      // Auth giả lập, chỉ dùng trong test
      requireAuth(req, res, next) {
        authCalls++;

        return res.status(401).json({
          success: false,
          data: null,
          message: "Vui lòng đăng nhập.",
          code: "UNAUTHORIZED",
          errors: [],
        });
      },

      publicDependencies: {
        async getPost(id) {
          detailCalls.push(id);

          if (id !== SOURCE_ID) {
            return null;
          }

          return makeDto(SOURCE_ID, "lost");
        },

        async getMatches(id) {
          matchingCalls.push(id);

          if (id === ERROR_ID) {
            throw new Error(
              "Internal database information"
            );
          }

          if (
            id === EMPTY_ID ||
            id === ADOPTION_ID
          ) {
            return {
              items: [],
            };
          }

          if (id !== SOURCE_ID) {
            return null;
          }

          return {
            items: [{
              post: makeDto(MATCH_ID, "found"),
              matchScore: 100,
            }],
          };
        },
      },
    })
  );

  await new Promise((resolve) => {
    server = app.listen(
      0,
      "127.0.0.1",
      resolve
    );
  });

  baseUrl =
    `http://127.0.0.1:${server.address().port}/api/posts`;
});

beforeEach(() => {
  authCalls = 0;
  matchingCalls.length = 0;
  detailCalls.length = 0;
});

after(async () => {
  await new Promise((resolve) => {
    server.close(resolve);
  });
});

async function request(path) {
  const response = await fetch(
    `${baseUrl}${path}`
  );

  return {
    status: response.status,
    headers: response.headers,
    body: await response.json(),
  };
}

// 1. Public API không yêu cầu đăng nhập
test("GET matches public tra ve 200 va dung DTO", async () => {
  const result = await request(
    `/${SOURCE_ID}/matches`
  );

  assert.equal(result.status, 200);
  assert.equal(authCalls, 0);

  assert.deepEqual(result.body, {
    success: true,
    data: {
      items: [{
        post: makeDto(MATCH_ID, "found"),
        matchScore: 100,
      }],
    },
    message: "Thành công",
  });

  assert.deepEqual(
    matchingCalls,
    [SOURCE_ID]
  );

  assert.match(
    result.headers.get("cache-control"),
    /no-store/
  );
});

// 2. Không có gợi ý
test("Khong co goi y tra ve items rong", async () => {
  const result = await request(
    `/${EMPTY_ID}/matches`
  );

  assert.equal(result.status, 200);

  assert.deepEqual(result.body.data, {
    items: [],
  });
});

// 3. Adoption không có Matching
test("Adoption tra ve items rong", async () => {
  const result = await request(
    `/${ADOPTION_ID}/matches`
  );

  assert.equal(result.status, 200);

  assert.deepEqual(result.body.data, {
    items: [],
  });
});

// 4. ID sai không gọi Service
test("GET matches ID sai tra ve 400", async () => {
  const result = await request(
    "/invalid-id/matches"
  );

  assert.equal(result.status, 400);
  assert.equal(result.body.success, false);

  assert.equal(
    result.body.code,
    "VALIDATION_ERROR"
  );

  assert.ok(
    result.body.errors.some(
      (error) => error.field === "id"
    )
  );

  assert.deepEqual(matchingCalls, []);
});

// 5. Bài không tồn tại, bị ẩn hoặc xóa
test("Bai nguon khong cong khai tra ve 404", async () => {
  for (const id of [
    MISSING_ID,
    HIDDEN_ID,
    DELETED_ID,
  ]) {
    const result = await request(
      `/${id}/matches`
    );

    assert.deepEqual(result.body, {
      success: false,
      data: null,
      message: "Không tìm thấy bài đăng.",
      code: "NOT_FOUND",
      errors: [],
    });

    assert.equal(result.status, 404);
  }
});

// 6. Lỗi hệ thống an toàn
test("GET matches loi he thong tra ve 500", async () => {
  const result = await request(
    `/${ERROR_ID}/matches`
  );

  assert.equal(result.status, 500);
  assert.equal(result.body.success, false);
  assert.equal(result.body.data, null);

  assert.equal(
    result.body.code,
    "INTERNAL_ERROR"
  );

  assert.deepEqual(result.body.errors, []);

  assert.equal(
    JSON.stringify(result.body).includes(
      "Internal database information"
    ),
    false
  );
});

// 7. Hồi quy route chi tiết bài đăng
test("Route detail cu khong bi anh huong", async () => {
  const result = await request(
    `/${SOURCE_ID}`
  );

  assert.equal(result.status, 200);
  assert.equal(result.body.success, true);

  assert.equal(
    result.body.data._id,
    SOURCE_ID
  );

  assert.deepEqual(
    detailCalls,
    [SOURCE_ID]
  );

  assert.deepEqual(matchingCalls, []);
});