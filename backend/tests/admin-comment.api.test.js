import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import express from "express";

import { AppError } from "../src/utils/appError.js";

import {
  notFound,
  errorHandler,
} from "../src/middleware/error.middleware.js";

import {
  createAdminCommentRouter,
} from "../src/routes/admin-comment.routes.js";

const ADMIN_ID = "100000000000000000000001";
const AUTHOR_ID = "100000000000000000000002";
const POST_ID = "300000000000000000000001";
const ROOT_ID = "400000000000000000000001";
const REPLY_ID = "400000000000000000000002";

const root = {
  _id: ROOT_ID,
  postId: POST_ID,
  authorId: AUTHOR_ID,
  author: {
    _id: AUTHOR_ID,
    name: "Fixture User",
    avatarUrl: null,
  },
  content: "Mong be som ve nha",
  parentId: null,
  replyToUserId: null,
  replyToUser: null,
  replyCount: 2,
  isEdited: false,
  createdAt: "2026-12-13T00:00:00.000Z",
  updatedAt: "2026-12-13T00:00:00.000Z",
};

// Chỉ dùng để kiểm thử API.
// Router vẫn sử dụng requireAdmin thật.
function testAuthenticate(req, res, next) {
  const role = req.get("x-test-role");

  if (!["user", "admin"].includes(role)) {
    return next(new AppError(
      401,
      "UNAUTHORIZED",
      "Vui lòng đăng nhập."
    ));
  }

  req.user = {
    id: role === "admin" ? ADMIN_ID : AUTHOR_ID,
    role,
  };

  next();
}

async function withApi(work, {
  realAuth = false,
  failure = null,
} = {}) {
  const calls = [];

  const app = express();

  app.use(express.json());

  app.use(
    "/api/admin/comments",

    createAdminCommentRouter({
      ...(realAuth ? {} : {
        authenticate: testAuthenticate,
      }),

      readService: {
        async listAdminComments(query) {
          calls.push({ method: "list", query });

          return {
            items: [root],
            page: query.page,
            limit: query.limit,
            total: 1,
            totalPages: 1,
          };
        },
      },

      mutationService: {
        async deleteCommentByAdmin(actorId, commentId) {
          calls.push({
            method: "delete",
            actorId,
            commentId,
          });

          if (failure) throw failure;

          return {
            commentId,
            deleted: true,
            deletedCount: commentId === ROOT_ID ? 3 : 1,
          };
        },
      },
    })
  );

  app.use(notFound);
  app.use(errorHandler);

  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");

  try {
    const base =
      `http://127.0.0.1:${server.address().port}/api/admin/comments`;

    async function request(path = "", {
      method = "GET",
      role,
      body,
    } = {}) {
      const res = await fetch(base + path, {
        method,
        headers: {
          ...(role ? { "x-test-role": role } : {}),

          ...(body === undefined ? {} : {
            "Content-Type": "application/json",
          }),
        },

        body: body === undefined
          ? undefined
          : JSON.stringify(body),
      });

      return {
        status: res.status,
        headers: res.headers,
        data: await res.json(),
      };
    }

    await work({ request, calls });
  } finally {
    await new Promise((resolve) => {
      server.close(resolve);
      server.closeAllConnections();
    });
  }
}

// 1. Guest không được truy cập Admin.
test("Admin comments reject guest using real auth", async () => {
  await withApi(async ({ request, calls }) => {
    for (const [method, path] of [
      ["GET", ""],
      ["DELETE", `/${ROOT_ID}`],
    ]) {
      const res = await request(path, { method });

      assert.equal(res.status, 401);
      assert.equal(res.data.code, "UNAUTHORIZED");
    }

    assert.equal(calls.length, 0);
  }, { realAuth: true });
});

// 2. User thường không được truy cập Admin.
test("Admin comments reject authenticated non-admin", async () => {
  await withApi(async ({ request, calls }) => {
    const list = await request("", {
      role: "user",
    });

    const remove = await request(`/${ROOT_ID}`, {
      role: "user",
      method: "DELETE",
    });

    assert.equal(list.status, 403);
    assert.equal(remove.status, 403);
    assert.equal(calls.length, 0);
  });
});

// 3. Admin xem danh sách và lọc bình luận.
test("Admin comments list forwards normalized filters", async () => {
  await withApi(async ({ request, calls }) => {
    const res = await request(
      `?keyword=meo&postId=${POST_ID}&authorId=${AUTHOR_ID}&page=2&limit=12`,
      { role: "admin" }
    );

    assert.equal(res.status, 200);
    assert.equal(res.data.success, true);

    assert.equal(
      res.headers.get("cache-control"),
      "private, no-store"
    );

    assert.deepEqual(calls[0].query, {
      keyword: "meo",
      postId: POST_ID,
      authorId: AUTHOR_ID,
      page: 2,
      limit: 12,
    });
  });
});

// 4. Query không hợp lệ.
test("Admin comment query rejects invalid parameters", async () => {
  await withApi(async ({ request, calls }) => {
    const res = await request("?postId=invalid", {
      role: "admin",
    });

    assert.equal(res.status, 400);
    assert.equal(res.data.code, "VALIDATION_ERROR");
    assert.equal(calls.length, 0);
  });
});

// 5. Xóa root và trả đúng deletedCount.
test("Admin root deletion returns cascade result", async () => {
  await withApi(async ({ request, calls }) => {
    const res = await request(`/${ROOT_ID}`, {
      role: "admin",
      method: "DELETE",
      body: { actorId: AUTHOR_ID },
    });

    assert.equal(res.status, 200);
    assert.equal(res.data.success, true);

    assert.deepEqual(res.data.data, {
      commentId: ROOT_ID,
      deleted: true,
      deletedCount: 3,
    });

    // Không tin actorId do client gửi.
    assert.equal(calls[0].actorId, ADMIN_ID);
  });
});

// 6. Xóa reply riêng lẻ.
test("Admin reply deletion returns single count", async () => {
  await withApi(async ({ request }) => {
    const res = await request(`/${REPLY_ID}`, {
      role: "admin",
      method: "DELETE",
    });

    assert.equal(res.status, 200);
    assert.equal(res.data.data.deletedCount, 1);
    assert.equal(res.data.data.commentId, REPLY_ID);
  });
});

// 7. ID sai bị chặn trước Service.
test("Admin delete rejects invalid comment ID", async () => {
  await withApi(async ({ request, calls }) => {
    const res = await request("/invalid", {
      role: "admin",
      method: "DELETE",
    });

    assert.equal(res.status, 400);
    assert.equal(res.data.code, "VALIDATION_ERROR");
    assert.equal(calls.length, 0);
  });
});

// 8. Không có endpoint Admin sửa nội dung.
test("Admin comment editing is not exposed", async () => {
  await withApi(async ({ request, calls }) => {
    const res = await request(`/${ROOT_ID}`, {
      role: "admin",
      method: "PATCH",
      body: { content: "Changed" },
    });

    assert.equal(res.status, 404);
    assert.equal(calls.length, 0);
  });
});

// 9. Giữ lỗi nghiệp vụ.
test("Admin comment API preserves not-found error", async () => {
  await withApi(async ({ request }) => {
    const res = await request(`/${ROOT_ID}`, {
      role: "admin",
      method: "DELETE",
    });

    assert.equal(res.status, 404);
    assert.equal(res.data.code, "NOT_FOUND");

  }, {
    failure: new AppError(
      404,
      "NOT_FOUND",
      "Không tìm thấy bình luận."
    ),
  });
});

// 10. Không tiết lộ lỗi hệ thống.
test("Admin comment API hides internal error details", async () => {
  await withApi(async ({ request }) => {
    const res = await request(`/${ROOT_ID}`, {
      role: "admin",
      method: "DELETE",
    });

    assert.equal(res.status, 500);
    assert.equal(res.data.code, "INTERNAL_ERROR");

    assert.equal(
      JSON.stringify(res.data).includes("fixture-private-error"),
      false
    );

  }, {
    failure: new Error("fixture-private-error"),
  });
});