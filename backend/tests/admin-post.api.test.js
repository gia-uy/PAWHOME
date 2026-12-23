import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import express from "express";

import { AppError } from "../src/utils/appError.js";
import { errorHandler } from "../src/middleware/error.middleware.js";

import {
  createAdminPostRouter,
} from "../src/routes/admin-post.routes.js";

import {
  createAdminPostApiService,
} from "../src/services/admin-post.service.js";

const POST_ID = "300000000000000000000001";
const ADMIN_ID = "100000000000000000000002";
const OWNER_ID = "100000000000000000000001";

const adminPost = {
  _id: POST_ID,
  authorId: OWNER_ID,
  author: {
    _id: OWNER_ID,
    name: "Fixture User",
    avatarUrl: null,
  },
  type: "lost",
  title: "Tim meo Muop",
  petName: "Muop",
  species: "cat",
  customSpecies: null,
  breed: null,
  gender: "unknown",
  ageMonths: null,
  colors: ["white"],
  characteristics: "Long trang",
  description: "Tim thu cung that lac",
  city: "79",
  area: "26734",
  eventDate: "2026-12-13",
  healthCondition: null,
  adoptionCondition: null,
  images: [{
    imageId: "400000000000000000000001",
    url: "https://example.com/pet.jpg",
  }],
  status: "active",
  commentCount: 0,
  isHidden: false,
  deletedAt: null,
  createdAt: "2026-12-13T00:00:00.000Z",
  updatedAt: "2026-12-13T00:00:00.000Z",
};

// Chỉ sử dụng trong file unit test.
// requireAdmin thật vẫn được sử dụng trong Router.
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
    id: role === "admin" ? ADMIN_ID : OWNER_ID,
    role,
  };

  next();
}

async function withApi(work, {
  realAuth = false,
  failure = null,
} = {}) {
  const calls = [];

  const service = {
    async listAdminPosts(query) {
      calls.push({ method: "list", query });

      return {
        items: [adminPost],
        page: query.page,
        limit: query.limit,
        total: 1,
        totalPages: 1,
      };
    },

    async updateVisibility(input) {
      calls.push({ method: "visibility", input });

      if (failure) throw failure;

      return {
        ...adminPost,
        isHidden: input.isHidden,
      };
    },

    async deletePost(input) {
      calls.push({ method: "delete", input });

      return {
        postId: input.postId,
        deleted: true,
      };
    },
  };

  const app = express();

  app.use(express.json());

  app.use("/api/admin/posts", createAdminPostRouter({
    ...(realAuth ? {} : {
      authenticate: testAuthenticate,
    }),
    service,
  }));

  app.use(errorHandler);

  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");

  try {
    const base =
      `http://127.0.0.1:${server.address().port}/api/admin/posts`;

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

// 1. Middleware thật chặn Guest.
test("Admin API rejects guest using real auth middleware", async () => {
  await withApi(async ({ request, calls }) => {
    for (const [method, path] of [
      ["GET", ""],
      ["PATCH", `/${POST_ID}/visibility`],
      ["DELETE", `/${POST_ID}`],
    ]) {
      const res = await request(path, { method });

      assert.equal(res.status, 401);
      assert.equal(res.data.code, "UNAUTHORIZED");
    }

    assert.equal(calls.length, 0);
  }, { realAuth: true });
});

// 2. requireAdmin thật chặn User.
test("Admin API rejects authenticated non-admin", async () => {
  await withApi(async ({ request, calls }) => {
    for (const [method, path] of [
      ["GET", ""],
      ["PATCH", `/${POST_ID}/visibility`],
      ["DELETE", `/${POST_ID}`],
    ]) {
      const res = await request(path, {
        method,
        role: "user",
      });

      assert.equal(res.status, 403);
      assert.equal(res.data.code, "FORBIDDEN");
    }

    assert.equal(calls.length, 0);
  });
});

// 3. Admin được lấy danh sách.
test("Admin can list posts with normalized filters", async () => {
  await withApi(async ({ request, calls }) => {
    const res = await request(
      "?visibility=hidden&status=all&page=2&limit=12",
      { role: "admin" }
    );

    assert.equal(res.status, 200);
    assert.equal(res.data.success, true);
    assert.equal(res.data.data.page, 2);
    assert.equal(res.headers.get("cache-control"), "private, no-store");

    assert.equal(calls[0].query.visibility, "hidden");
    assert.equal(calls[0].query.status, "all");
    assert.equal(calls[0].query.page, 2);
  });
});

// 4. Query sai.
test("Invalid admin query is rejected before service call", async () => {
  await withApi(async ({ request, calls }) => {
    const res = await request("?visibility=deleted", {
      role: "admin",
    });

    assert.equal(res.status, 400);
    assert.equal(res.data.code, "VALIDATION_ERROR");
    assert.equal(calls.length, 0);
  });
});

// 5. Admin ẩn và hiện bài.
test("Admin can hide and show posts", async () => {
  await withApi(async ({ request, calls }) => {
    for (const isHidden of [true, false]) {
      const res = await request(`/${POST_ID}/visibility`, {
        role: "admin",
        method: "PATCH",
        body: { isHidden },
      });

      assert.equal(res.status, 200);
      assert.equal(res.data.success, true);
      assert.equal(res.data.data.isHidden, isHidden);
    }

    assert.equal(calls[0].input.actorId, ADMIN_ID);
    assert.equal(calls[0].input.postId, POST_ID);
    assert.equal(calls[0].input.isHidden, true);
  });
});

// 6. Body sai hoặc cố gửi trường hệ thống.
test("Admin visibility rejects invalid and extra body fields", async () => {
  await withApi(async ({ request, calls }) => {
    for (const body of [
      { isHidden: "true" },
      { isHidden: true, actorId: OWNER_ID },
      { isHidden: true, title: "Changed title" },
    ]) {
      const res = await request(`/${POST_ID}/visibility`, {
        method: "PATCH",
        role: "admin",
        body,
      });

      assert.equal(res.status, 400);
      assert.equal(res.data.code, "VALIDATION_ERROR");
    }

    assert.equal(calls.length, 0);
  });
});

// 7. ID sai.
test("Admin API rejects invalid post ID", async () => {
  await withApi(async ({ request, calls }) => {
    const res = await request("/invalid-id", {
      method: "DELETE",
      role: "admin",
    });

    assert.equal(res.status, 400);
    assert.equal(res.data.code, "VALIDATION_ERROR");
    assert.equal(calls.length, 0);
  });
});

// 8. Admin xóa bài.
test("Admin delete returns contract result", async () => {
  await withApi(async ({ request, calls }) => {
    const res = await request(`/${POST_ID}`, {
      method: "DELETE",
      role: "admin",
    });

    assert.equal(res.status, 200);
    assert.equal(res.data.success, true);
    assert.deepEqual(res.data.data, {
      postId: POST_ID,
      deleted: true,
    });

    assert.equal(calls[0].input.actorId, ADMIN_ID);
  });
});

// 9. Giữ đúng lỗi nghiệp vụ.
test("Admin API preserves NOT_FOUND business error", async () => {
  await withApi(async ({ request }) => {
    const res = await request(`/${POST_ID}/visibility`, {
      method: "PATCH",
      role: "admin",
      body: { isHidden: true },
    });

    assert.equal(res.status, 404);
    assert.equal(res.data.code, "NOT_FOUND");
  }, {
    failure: new AppError(404, "NOT_FOUND", "Không tìm thấy."),
  });
});

// 10. Không trả chi tiết lỗi hệ thống.
test("Admin API hides internal error details", async () => {
  await withApi(async ({ request }) => {
    const res = await request(`/${POST_ID}/visibility`, {
      method: "PATCH",
      role: "admin",
      body: { isHidden: true },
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

// 11. Đọc DTO trong cùng transaction.
test("Admin API service reads DTO before commit", async () => {
  const events = [];
  const session = { name: "transaction" };

  const service = createAdminPostApiService({
    readService: {
      async getAdminPostById(postId, options) {
        assert.equal(postId, POST_ID);
        assert.equal(options.session, session);
        events.push("read");

        return { ...adminPost, isHidden: true };
      },
    },

    async setVisibility(input) {
      assert.equal(input.session, session);
      assert.equal(input.actorId, ADMIN_ID);
      events.push("write");
    },

    async runTransaction(work) {
      const result = await work(session);
      events.push("commit");
      return result;
    },

    async revalidate() {
      events.push("revalidate");
    },
  });

  const result = await service.updateVisibility({
    postId: POST_ID,
    actorId: ADMIN_ID,
    isHidden: true,
  });

  assert.equal(result.isHidden, true);
  assert.deepEqual(events, [
    "write",
    "read",
    "commit",
    "revalidate",
  ]);
});

// 12. Không revalidation khi transaction thất bại.
test("Admin API service skips revalidation on mutation failure", async () => {
  let revalidated = false;

  const service = createAdminPostApiService({
    async setVisibility() {
      throw new Error("Mutation failed");
    },

    runTransaction: (work) => work({}),

    async revalidate() {
      revalidated = true;
    },
  });

  await assert.rejects(
    service.updateVisibility({
      postId: POST_ID,
      actorId: ADMIN_ID,
      isHidden: true,
    }),
    /Mutation failed/
  );

  assert.equal(revalidated, false);
});

// 13. Chuyển PostSummary thành Delete Result.
test("Admin API service maps deletion result", async () => {
  const service = createAdminPostApiService({
    async removePost(input) {
      assert.equal(input.actorId, ADMIN_ID);

      return {
        _id: input.postId,
        deletedAt: "2026-12-21T00:00:00.000Z",
      };
    },
  });

  assert.deepEqual(
    await service.deletePost({
      postId: POST_ID,
      actorId: ADMIN_ID,
    }),
    {
      postId: POST_ID,
      deleted: true,
    }
  );
});