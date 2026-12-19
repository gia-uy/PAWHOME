import test, {
  before,
  after,
  beforeEach,
} from "node:test";

import assert from "node:assert/strict";
import express from "express";

import {
  createPostRouter,
} from "../src/routes/post.routes.js";

const OWNER = "100000000000000000000001";
const OTHER = "100000000000000000000002";
const POST_ID = "300000000000000000000001";

let server;
let baseUrl;
let failure = null;

const calls = [];

class FixtureAppError extends Error {
  constructor(status, code, message, errors = []) {
    super(message);

    this.status = status;
    this.code = code;
    this.errors = errors;
  }
}

// Auth Middleware giả lập, chỉ dùng trong test
function fixtureRequireAuth(req, res, next) {
  const actor = req.headers["x-test-actor"];

  if (!["owner", "other"].includes(actor)) {
    return res.status(401).json({
      success: false,
      data: null,
      message: "Vui lòng đăng nhập.",
      code: "UNAUTHORIZED",
    });
  }

  req.user = {
    id: actor === "owner" ? OWNER : OTHER,
    role: "user",
  };

  return next();
}

// Error Middleware giả lập, chỉ dùng trong test
function fixtureErrorHandler(error, req, res, next) {
  if (error instanceof FixtureAppError) {
    return res.status(error.status).json({
      success: false,
      data: null,
      message: error.message,
      code: error.code,
      ...(error.errors.length
        ? { errors: error.errors }
        : {}),
    });
  }

  return res.status(500).json({
    success: false,
    data: null,
    message: "Đã xảy ra lỗi hệ thống.",
    code: "INTERNAL_ERROR",
  });
}

function makeDto(authorId, title) {
  return {
    _id: POST_ID,
    authorId,
    title,
    type: "lost",
    status: "active",
    isHidden: false,
    deletedAt: null,
  };
}

// Mutation Service giả lập để kiểm thử HTTP
const mutationDependencies = {
  async createPost(authorId, body) {
    calls.push({
      method: "POST",
      authorId,
      body,
    });

    if (failure) {
      throw failure;
    }

    return makeDto(authorId, body.title);
  },

  async updatePost(authorId, postId, body) {
    calls.push({
      method: "PATCH",
      authorId,
      postId,
      body,
    });

    if (failure) {
      throw failure;
    }

    return makeDto(authorId, body.title);
  },

  async deletePost(authorId, postId) {
    calls.push({
      method: "DELETE",
      authorId,
      postId,
    });

    if (failure) {
      throw failure;
    }

    return {
      postId,
      deleted: true,
    };
  },
};

// Khởi động Express riêng cho bộ test
before(async () => {
  const app = express();

  app.use(express.json());

  app.use(
    "/api/posts",
    createPostRouter({
      requireAuth: fixtureRequireAuth,
      mutationDependencies,
    })
  );

  app.use(fixtureErrorHandler);

  await new Promise((resolve) => {
    server = app.listen(0, "127.0.0.1", resolve);
  });

  baseUrl =
    `http://127.0.0.1:${server.address().port}`;
});

beforeEach(() => {
  calls.length = 0;
  failure = null;
});

after(async () => {
  await new Promise((resolve) => {
    server.close(resolve);
  });
});

async function request(
  method,
  path,
  actor,
  body
) {
  const headers = {};

  if (actor) {
    headers["x-test-actor"] = actor;
  }

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(
    `${baseUrl}/api/posts${path}`,
    {
      method,
      headers,
      body: body === undefined
        ? undefined
        : JSON.stringify(body),
    }
  );

  return {
    status: response.status,
    headers: response.headers,
    body: await response.json(),
  };
}

// 1. Khách không được tạo, sửa, xóa bài
test("Khach khong duoc ghi du lieu", async () => {
  for (const method of ["POST", "PATCH", "DELETE"]) {
    const result = await request(
      method,
      method === "POST" ? "" : `/${POST_ID}`,
      null
    );

    assert.equal(result.status, 401);
    assert.equal(result.body.code, "UNAUTHORIZED");
  }

  assert.equal(calls.length, 0);
});

// 2. POST thành công
test("POST tao bai tra ve 201", async () => {
  const payload = {
    title: "Tìm bé mèo Mướp",
  };

  const result = await request(
    "POST",
    "",
    "owner",
    payload
  );

  assert.equal(result.status, 201);
  assert.equal(result.body.success, true);
  assert.equal(result.body.data.authorId, OWNER);

  assert.deepEqual(calls[0], {
    method: "POST",
    authorId: OWNER,
    body: payload,
  });

  assert.match(
    result.headers.get("cache-control"),
    /no-store/
  );
});

// 3. PATCH thành công
test("PATCH chinh sua bai tra ve 200", async () => {
  const payload = {
    title: "Tiêu đề mới",
  };

  const result = await request(
    "PATCH",
    `/${POST_ID}`,
    "owner",
    payload
  );

  assert.equal(result.status, 200);
  assert.equal(result.body.success, true);
  assert.equal(
    result.body.data.title,
    payload.title
  );

  assert.deepEqual(calls[0], {
    method: "PATCH",
    authorId: OWNER,
    postId: POST_ID,
    body: payload,
  });

  assert.match(
    result.headers.get("cache-control"),
    /no-store/
  );
});

// 4. DELETE thành công
test("DELETE bai dang tra ve 200", async () => {
  const result = await request(
    "DELETE",
    `/${POST_ID}`,
    "owner"
  );

  assert.equal(result.status, 200);
  assert.equal(result.body.success, true);

  assert.deepEqual(result.body.data, {
    postId: POST_ID,
    deleted: true,
  });

  assert.deepEqual(calls[0], {
    method: "DELETE",
    authorId: OWNER,
    postId: POST_ID,
  });

  assert.match(
    result.headers.get("cache-control"),
    /no-store/
  );
});

// 5. ID không hợp lệ
test("PATCH va DELETE ID sai tra ve 400", async () => {
  for (const method of ["PATCH", "DELETE"]) {
    const result = await request(
      method,
      "/invalid-id",
      "owner"
    );

    assert.equal(result.status, 400);
    assert.equal(
      result.body.code,
      "VALIDATION_ERROR"
    );
  }

  assert.equal(calls.length, 0);
});

// 6. Lỗi validation từ Service
test("POST validation error tra ve 400", async () => {
  failure = new FixtureAppError(
    400,
    "VALIDATION_ERROR",
    "Dữ liệu không hợp lệ.",
    [{
      field: "title",
      message: "Tiêu đề không hợp lệ.",
    }]
  );

  const result = await request(
    "POST",
    "",
    "owner",
    { title: "" }
  );

  assert.equal(result.status, 400);
  assert.equal(result.body.success, false);

  assert.deepEqual(result.body.errors, failure.errors);
});

// 7. Không được sửa bài người khác
test("PATCH bai nguoi khac tra ve 403", async () => {
  failure = new FixtureAppError(
    403,
    "FORBIDDEN",
    "Không có quyền chỉnh sửa."
  );

  const result = await request(
    "PATCH",
    `/${POST_ID}`,
    "other",
    { title: "Tiêu đề mới" }
  );

  assert.equal(result.status, 403);
  assert.equal(result.body.code, "FORBIDDEN");
  assert.equal(calls[0].authorId, OTHER);
});

// 8. Không được xóa bài người khác
test("DELETE bai nguoi khac tra ve 403", async () => {
  failure = new FixtureAppError(
    403,
    "FORBIDDEN",
    "Không có quyền xóa."
  );

  const result = await request(
    "DELETE",
    `/${POST_ID}`,
    "other"
  );

  assert.equal(result.status, 403);
  assert.equal(result.body.code, "FORBIDDEN");
  assert.equal(calls[0].authorId, OTHER);
});

// 9. Không tìm thấy bài khi sửa
test("PATCH bai khong ton tai tra ve 404", async () => {
  failure = new FixtureAppError(
    404,
    "NOT_FOUND",
    "Không tìm thấy bài đăng."
  );

  const result = await request(
    "PATCH",
    `/${POST_ID}`,
    "owner",
    { title: "Tiêu đề mới" }
  );

  assert.equal(result.status, 404);
  assert.equal(result.body.code, "NOT_FOUND");
});

// 10. Không tìm thấy bài khi xóa
test("DELETE bai khong ton tai tra ve 404", async () => {
  failure = new FixtureAppError(
    404,
    "NOT_FOUND",
    "Không tìm thấy bài đăng."
  );

  const result = await request(
    "DELETE",
    `/${POST_ID}`,
    "owner"
  );

  assert.equal(result.status, 404);
  assert.equal(result.body.code, "NOT_FOUND");
});

// 11. Ảnh không khả dụng
test("Upload khong kha dung tra ve 409", async () => {
  failure = new FixtureAppError(
    409,
    "UPLOAD_NOT_AVAILABLE",
    "Ảnh không khả dụng."
  );

  const result = await request(
    "POST",
    "",
    "owner",
    { title: "Tìm bé Mướp" }
  );

  assert.equal(result.status, 409);
  assert.equal(
    result.body.code,
    "UPLOAD_NOT_AVAILABLE"
  );
});

// 12. Không lộ thông tin lỗi hệ thống
test("Loi he thong tra ve 500 an toan", async () => {
  failure = new Error(
    "Internal database information"
  );

  const result = await request(
    "POST",
    "",
    "owner",
    { title: "Tìm bé Mướp" }
  );

  assert.equal(result.status, 500);
  assert.equal(result.body.code, "INTERNAL_ERROR");

  assert.equal(
    JSON.stringify(result.body).includes(
      "Internal database information"
    ),
    false
  );
});