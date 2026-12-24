
import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { once } from "node:events";

import {
  createCommentRouter,
} from "../src/routes/comment.routes.js";

const postId = "507f1f77bcf86cd799439011";
const commentId = "507f1f77bcf86cd799439012";
const userId = "507f1f77bcf86cd799439013";
const adminId = "507f1f77bcf86cd799439014";

class TestAppError extends Error {
  constructor(status, code, message, errors = []) {
    super(message);
    this.status = status;
    this.code = code;
    this.errors = errors;
  }
}

function success(
  res,
  data,
  message = "Thành công",
  status = 200,
) {
  return res.status(status).json({
    success: true,
    data,
    message,
  });
}

function createCommentDto(overrides = {}) {
  return {
    _id: commentId,
    postId,
    authorId: userId,

    author: {
      _id: userId,
      name: "Test User",
      avatarUrl: null,
    },

    content: "Mong bé sớm về nhà!",
    parentId: null,
    replyToUserId: null,
    replyToUser: null,
    replyCount: 0,
    isEdited: false,
    createdAt: "2026-12-19T08:00:00.000Z",
    updatedAt: "2026-12-19T08:00:00.000Z",

    ...overrides,
  };
}

function paged(items = []) {
  return {
    items,
    page: 1,
    limit: 12,
    total: items.length,
    totalPages: items.length ? 1 : 0,
  };
}

async function createFixture(t, {
  publicOverrides = {},
  mutationOverrides = {},
  deletedCount = 3,
} = {}) {
  const calls = {
    auth: 0,
    listRoots: [],
    listReplies: [],
    create: [],
    update: [],
    remove: [],
  };

  const publicService = {
    async listRootComments(...args) {
      calls.listRoots.push(args);

      return paged([createCommentDto()]);
    },

    async listReplies(...args) {
      calls.listReplies.push(args);

      return paged();
    },

    ...publicOverrides,
  };

  const mutationService = {
    async createComment(...args) {
      calls.create.push(args);

      const [authorId, , body] = args;

      return createCommentDto({
        authorId,

        author: {
          _id: authorId,
          name: "Test User",
          avatarUrl: null,
        },

        content: body.content,
      });
    },

    async updateComment(...args) {
      calls.update.push(args);

      return createCommentDto({
        content: args[2].content,
        isEdited: true,
      });
    },

    async deleteComment(...args) {
      calls.remove.push(args);

      return {
        commentId: args[1],
        deleted: true,
        deletedCount,
      };
    },

    ...mutationOverrides,
  };

  function requireAuth(req, res, next) {
    calls.auth++;

    const authorization = req.get("Authorization");

    if (authorization === "Bearer test-user") {
      req.user = { id: userId, role: "user" };
      return next();
    }

    if (authorization === "Bearer test-admin") {
      req.user = { id: adminId, role: "admin" };
      return next();
    }

    if (authorization === "Bearer invalid-role") {
      req.user = { id: userId, role: "guest" };
      return next();
    }

    if (authorization === "Bearer missing-user") {
      return next();
    }

    return next(
      new TestAppError(
        401,
        "UNAUTHORIZED",
        "Vui lòng đăng nhập.",
      ),
    );
  }

  const app = express();

  app.use(express.json());

  app.use(
    "/api",
    createCommentRouter({
      requireAuth,
      AppError: TestAppError,
      success,
      publicService,
      mutationService,
    }),
  );

  // Test-only error handler.
  app.use((error, req, res, next) => {
    if (error instanceof TestAppError) {
      return res.status(error.status).json({
        success: false,
        data: null,
        code: error.code,
        message: error.message,
        errors: error.errors,
      });
    }

    return res.status(500).json({
      success: false,
      data: null,
      code: "INTERNAL_ERROR",
      message: "Lỗi hệ thống.",
      errors: [],
    });
  });

  const server = app.listen(0, "127.0.0.1");

  await once(server, "listening");

  t.after(
    () =>
      new Promise((resolve, reject) => {
        server.close((error) => {
          if (error) {
            reject(error);
          } else {
            resolve();
          }
        });
      }),
  );

  const baseUrl =
    `http://127.0.0.1:${server.address().port}`;

  async function request(path, {
    method = "GET",
    token,
    body,
  } = {}) {
    const headers = {};

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    if (body !== undefined) {
      headers["Content-Type"] = "application/json";
    }

    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body:
        body === undefined
          ? undefined
          : JSON.stringify(body),
    });

    return {
      status: response.status,
      headers: response.headers,
      json: await response.json(),
    };
  }

  return { request, calls };
}

test("GET root comments is public and forwards query parameters", async (t) => {
  const { request, calls } = await createFixture(t);

  const result = await request(
    `/api/posts/${postId}/comments?page=1&limit=12`,
  );

  assert.equal(result.status, 200);
  assert.equal(result.json.success, true);
  assert.equal(result.json.data.items.length, 1);
  assert.equal(Object.hasOwn(result.json.data.items[0], "isDeleted"), false);
  assert.equal(Object.hasOwn(result.json.data.items[0], "deletedAt"), false);
  assert.equal(result.headers.get("cache-control"), "no-store");
  assert.equal(calls.auth, 0);
  assert.equal(calls.listRoots[0][0], postId);
  assert.equal(calls.listRoots[0][1].page, "1");
  assert.equal(calls.listRoots[0][1].limit, "12");
});

test("GET replies is public", async (t) => {
  const { request, calls } = await createFixture(t);

  const result = await request(
    `/api/comments/${commentId}/replies`,
  );

  assert.equal(result.status, 200);
  assert.equal(result.json.success, true);
  assert.deepEqual(result.json.data.items, []);
  assert.equal(calls.auth, 0);
  assert.equal(calls.listReplies[0][0], commentId);
});

test("rejects unauthenticated create, update and delete requests", async (t) => {
  const { request, calls } = await createFixture(t);

  const requests = [
    [
      `/api/posts/${postId}/comments`,
      "POST",
    ],
    [
      `/api/comments/${commentId}`,
      "PATCH",
    ],
    [
      `/api/comments/${commentId}`,
      "DELETE",
    ],
  ];

  for (const [path, method] of requests) {
    const result = await request(path, {
      method,
      body: { content: "Test" },
    });

    assert.equal(result.status, 401);
    assert.equal(result.json.code, "UNAUTHORIZED");
    assert.equal(
      result.headers.get("cache-control"),
      "private, no-store",
    );
  }

  assert.equal(calls.auth, 3);
  assert.equal(calls.create.length, 0);
  assert.equal(calls.update.length, 0);
  assert.equal(calls.remove.length, 0);
});

test("POST creates a comment using the authenticated user ID", async (t) => {
  const { request, calls } = await createFixture(t);

  const body = { content: "Bình luận mới" };

  const result = await request(
    `/api/posts/${postId}/comments`,
    {
      method: "POST",
      token: "test-user",
      body,
    },
  );

  assert.equal(result.status, 201);
  assert.equal(result.json.success, true);
  assert.equal(result.json.data.authorId, userId);
  assert.equal(Object.hasOwn(result.json.data, "isDeleted"), false);
  assert.equal(Object.hasOwn(result.json.data, "deletedAt"), false);

  assert.deepEqual(calls.create[0], [
    userId,
    postId,
    body,
  ]);
});

test("allows an authenticated admin to create a comment", async (t) => {
  const { request, calls } = await createFixture(t);

  const result = await request(
    `/api/posts/${postId}/comments`,
    {
      method: "POST",
      token: "test-admin",
      body: { content: "Bình luận từ Admin" },
    },
  );

  assert.equal(result.status, 201);
  assert.equal(calls.create[0][0], adminId);
});

test("PATCH forwards editing requests to the mutation service", async (t) => {
  const { request, calls } = await createFixture(t);

  const body = { content: "Nội dung mới" };

  const result = await request(
    `/api/comments/${commentId}`,
    {
      method: "PATCH",
      token: "test-user",
      body,
    },
  );

  assert.equal(result.status, 200);
  assert.equal(result.json.data.isEdited, true);
  assert.equal(Object.hasOwn(result.json.data, "isDeleted"), false);
  assert.equal(Object.hasOwn(result.json.data, "deletedAt"), false);

  assert.deepEqual(calls.update[0], [
    userId,
    commentId,
    body,
  ]);
});

test("DELETE returns the cascade hard-delete response shape", async (t) => {
  const { request, calls } = await createFixture(t);

  const result = await request(
    `/api/comments/${commentId}`,
    {
      method: "DELETE",
      token: "test-user",
    },
  );

  assert.equal(result.status, 200);

  assert.deepEqual(result.json.data, {
    commentId,
    deleted: true,
    deletedCount: 3,
  });
  assert.equal(result.json.success, true);
  assert.equal(result.json.message, "Xóa bình luận thành công.");
  assert.equal(result.headers.get("cache-control"), "private, no-store");

  assert.deepEqual(calls.remove[0], [
    userId,
    commentId,
  ]);
});

test("DELETE forwards a single-record deletedCount", async (t) => {
  const { request } = await createFixture(t, { deletedCount: 1 });

  const result = await request(`/api/comments/${commentId}`, {
    method: "DELETE",
    token: "test-user",
  });

  assert.equal(result.status, 200);
  assert.deepEqual(result.json.data, {
    commentId,
    deleted: true,
    deletedCount: 1,
  });
});

test("DELETE forwards not-found for an already removed comment", async (t) => {
  const { request } = await createFixture(t, {
    mutationOverrides: {
      async deleteComment() {
        throw new TestAppError(404, "NOT_FOUND", "Không tìm thấy bình luận.");
      },
    },
  });

  const result = await request(`/api/comments/${commentId}`, {
    method: "DELETE",
    token: "test-user",
  });

  assert.equal(result.status, 404);
  assert.equal(result.json.success, false);
  assert.equal(result.json.code, "NOT_FOUND");
  assert.equal(result.json.data, null);
});

test("DELETE forwards ownership failures without a deletion result", async (t) => {
  const { request } = await createFixture(t, {
    mutationOverrides: {
      async deleteComment() {
        throw new TestAppError(403, "FORBIDDEN", "Không có quyền xóa bình luận.");
      },
    },
  });

  const result = await request(`/api/comments/${commentId}`, {
    method: "DELETE",
    token: "test-user",
  });

  assert.equal(result.status, 403);
  assert.equal(result.json.success, false);
  assert.equal(result.json.code, "FORBIDDEN");
  assert.equal(result.json.data, null);
});

test("rejects invalid roles and missing authenticated user data", async (t) => {
  const { request, calls } = await createFixture(t);

  const path = `/api/posts/${postId}/comments`;

  const forbidden = await request(path, {
    method: "POST",
    token: "invalid-role",
    body: { content: "Test" },
  });

  assert.equal(forbidden.status, 403);
  assert.equal(forbidden.json.code, "FORBIDDEN");

  const unauthorized = await request(path, {
    method: "POST",
    token: "missing-user",
    body: { content: "Test" },
  });

  assert.equal(unauthorized.status, 401);
  assert.equal(unauthorized.json.code, "UNAUTHORIZED");
  assert.equal(calls.create.length, 0);
});

test("forwards validation errors using the shared envelope shape", async (t) => {
  const { request } = await createFixture(t, {
    mutationOverrides: {
      async createComment() {
        throw new TestAppError(
          400,
          "VALIDATION_ERROR",
          "Dữ liệu không hợp lệ.",
          [
            {
              field: "content",
              message: "Nội dung không hợp lệ.",
            },
          ],
        );
      },
    },
  });

  const result = await request(
    `/api/posts/${postId}/comments`,
    {
      method: "POST",
      token: "test-user",
      body: { content: "" },
    },
  );

  assert.equal(result.status, 400);
  assert.equal(result.json.success, false);
  assert.equal(result.json.data, null);
  assert.equal(result.json.code, "VALIDATION_ERROR");
  assert.equal(result.json.errors[0].field, "content");
});

test("forwards service ownership errors", async (t) => {
  const { request } = await createFixture(t, {
    mutationOverrides: {
      async updateComment() {
        throw new TestAppError(
          403,
          "FORBIDDEN",
          "Không có quyền sửa bình luận.",
        );
      },
    },
  });

  const result = await request(
    `/api/comments/${commentId}`,
    {
      method: "PATCH",
      token: "test-user",
      body: { content: "Test" },
    },
  );

  assert.equal(result.status, 403);
  assert.equal(result.json.code, "FORBIDDEN");
});

test("forwards not-found errors from public reads", async (t) => {
  const { request } = await createFixture(t, {
    publicOverrides: {
      async listRootComments() {
        throw new TestAppError(
          404,
          "NOT_FOUND",
          "Không tìm thấy bài đăng.",
        );
      },
    },
  });

  const result = await request(
    `/api/posts/${postId}/comments`,
  );

  assert.equal(result.status, 404);
  assert.equal(result.json.code, "NOT_FOUND");
});

test("forwards unexpected errors without exposing internal details", async (t) => {
  const { request } = await createFixture(t, {
    publicOverrides: {
      async listReplies() {
        throw new Error("Private database failure");
      },
    },
  });

  const result = await request(
    `/api/comments/${commentId}/replies`,
  );

  assert.equal(result.status, 500);
  assert.equal(result.json.code, "INTERNAL_ERROR");
  assert.equal(result.json.message, "Lỗi hệ thống.");

  assert.equal(
    JSON.stringify(result.json).includes("Private database failure"),
    false,
  );
});

test("requires the authentication middleware dependency", () => {
  assert.throws(
    () => createCommentRouter(),
    /requireAuth middleware is required/,
  );
});
