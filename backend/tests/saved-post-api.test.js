import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { once } from "node:events";

import { createSavedPostRouter } from "../src/routes/saved-post.routes.js";

import {
  validateSavedPostId,
  validateSavedPostListQuery,
  validateSavedPostMutationBody,
} from "../src/validators/saved-post.validator.js";

const userId = "100000000000000000000001";
const adminId = "100000000000000000000002";
const postId = "300000000000000000000001";
const savedId = "500000000000000000000001";
const createdAt = "2026-12-19T02:00:00.000Z";
const basePath = "/api/saved-posts";
const itemPath = `${basePath}/${postId}`;

class TestAppError extends Error {
  constructor(status, code, message, errors = []) {
    super(message);
    Object.assign(this, { status, code, errors });
  }
}

// Test-only versions of the shared TV2 helpers.
function success(res, data, message = "Thành công", status = 200) {
  return res.status(status).json({ success: true, data, message });
}

const post = {
  _id: postId,
  authorId: adminId,
  author: { _id: adminId, name: "Test User", avatarUrl: null },
  type: "lost",
  title: "Tìm bé mèo thất lạc",
  petName: null,
  species: "cat",
  customSpecies: null,
  breed: null,
  gender: "unknown",
  ageMonths: null,
  colors: ["white"],
  characteristics: null,
  description: "Mong mọi người giúp tìm bé.",
  city: "79",
  area: "26800",
  eventDate: "2026-12-18",
  healthCondition: null,
  adoptionCondition: null,
  images: [{
    imageId: "200000000000000000000001",
    url: "https://example.test/pet.jpg",
  }],
  status: "completed",
  commentCount: 2,
  createdAt,
  updatedAt: createdAt,
};

function requireValid(validation) {
  if (!validation.valid) {
    throw new TestAppError(
      400,
      "VALIDATION_ERROR",
      "Dữ liệu không hợp lệ.",
      validation.errors,
    );
  }

  return validation.data;
}

async function createFixture(t, { overrides = {} } = {}) {
  const calls = { auth: 0, list: [], status: [], save: [], remove: [] };
  const saved = new Set();

  const keyFor = (actor, id) => `${actor}:${id}`;

  const savedPostService = {
    async listSavedPosts(actor, query) {
      calls.list.push([actor, query]);
      const { page, limit } = requireValid(validateSavedPostListQuery(query));
      const total = saved.has(keyFor(actor, postId)) ? 1 : 0;

      return {
        items: total && page === 1 ? [{ _id: savedId, post, createdAt }] : [],
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      };
    },

    async getSavedPostStatus(actor, id) {
      calls.status.push([actor, id]);
      const { postId: normalizedId } = requireValid(validateSavedPostId(id));

      return {
        postId: normalizedId,
        isSaved: saved.has(keyFor(actor, normalizedId)),
      };
    },

    async savePost(actor, id, body) {
      calls.save.push([actor, id, body]);
      const { postId: normalizedId } = requireValid(validateSavedPostId(id));
      requireValid(validateSavedPostMutationBody(body));
      const key = keyFor(actor, normalizedId);
      const created = !saved.has(key);
      saved.add(key);

      return { data: { postId: normalizedId, isSaved: true }, created };
    },

    async unsavePost(actor, id, body) {
      calls.remove.push([actor, id, body]);
      const { postId: normalizedId } = requireValid(validateSavedPostId(id));
      requireValid(validateSavedPostMutationBody(body));
      saved.delete(keyFor(actor, normalizedId));

      return { postId: normalizedId, isSaved: false };
    },

    ...overrides,
  };

  function requireAuth(req, res, next) {
    calls.auth++;

    const auth = req.get("Authorization");

    if (auth === "Bearer test-user") {
      req.user = { id: userId, role: "user" };
      return next();
    }

    if (auth === "Bearer test-admin") {
      req.user = { id: adminId, role: "admin" };
      return next();
    }

    if (auth === "Bearer invalid-role") {
      req.user = { id: userId, role: "guest" };
      return next();
    }

    if (auth === "Bearer invalid-id") {
      req.user = { id: "invalid", role: "user" };
      return next();
    }

    if (auth === "Bearer missing-user") {
      return next();
    }

    return next(new TestAppError(401, "UNAUTHORIZED", "Vui lòng đăng nhập."));
  }

  const app = express();
  app.use(express.json());
  app.use(
    basePath,
    createSavedPostRouter({
      requireAuth,
      AppError: TestAppError,
      success,
      savedPostService,
    }),
  );

  // Test-only centralized error handler; not production middleware.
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
    });
  });

  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const origin = `http://127.0.0.1:${server.address().port}`;

  async function request(path, { method = "GET", token, body } = {}) {
    const headers = {};

    if (token) headers.Authorization = `Bearer ${token}`;
    if (body !== undefined) headers["Content-Type"] = "application/json";

    const response = await fetch(origin + path, {
      method,
      headers,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });

    return {
      status: response.status,
      json: await response.json(),
      headers: response.headers,
    };
  }

  return { request, calls, saved };
}

function assertPrivate(response) {
  assert.equal(response.headers.get("cache-control"), "private, no-store");
}

test("all four SavedPosts endpoints require authentication", async (t) => {
  const { request, calls } = await createFixture(t);

  for (const [method, path] of [
    ["GET", basePath],
    ["GET", itemPath],
    ["POST", itemPath],
    ["DELETE", itemPath],
  ]) {
    const response = await request(path, { method });
    assert.equal(response.status, 401);
    assert.equal(response.json.code, "UNAUTHORIZED");
    assert.equal(response.json.data, null);
    assertPrivate(response);
  }

  assert.equal(calls.auth, 4);
  assert.equal(calls.list.length + calls.status.length + calls.save.length + calls.remove.length, 0);
});

test("GET list forwards authenticated user and pagination", async (t) => {
  const { request, calls } = await createFixture(t);

  await request(itemPath, { method: "POST", token: "test-user" });
  const result = await request(`${basePath}?page=1&limit=5`, { token: "test-user" });

  assert.equal(result.status, 200);
  assert.equal(result.json.success, true);
  assert.deepEqual(result.json.data, {
    items: [{ _id: savedId, post, createdAt }],
    page: 1,
    limit: 5,
    total: 1,
    totalPages: 1,
  });

  assert.equal(calls.list[0][0], userId);
  assert.equal(calls.list[0][1].page, "1");
  assert.equal(calls.list[0][1].limit, "5");
  assertPrivate(result);
});

test("GET list returns a properly paginated empty result", async (t) => {
  const { request } = await createFixture(t);
  const result = await request(basePath, { token: "test-user" });

  assert.equal(result.status, 200);
  assert.deepEqual(result.json.data, {
    items: [], page: 1, limit: 12, total: 0, totalPages: 0,
  });
  assertPrivate(result);
});

test("GET status returns only postId and isSaved for the current account", async (t) => {
  const { request, calls } = await createFixture(t);

  let result = await request(itemPath, { token: "test-user" });
  assert.deepEqual(result.json.data, { postId, isSaved: false });

  await request(itemPath, { method: "POST", token: "test-user" });
  result = await request(itemPath, { token: "test-user" });

  assert.equal(result.status, 200);
  assert.deepEqual(result.json.data, { postId, isSaved: true });
  assert.deepEqual(calls.status, [[userId, postId], [userId, postId]]);
  assertPrivate(result);
});

test("POST returns 201 for the first save and 200 for repeated saves", async (t) => {
  const { request, saved, calls } = await createFixture(t);

  const first = await request(itemPath, { method: "POST", token: "test-user" });
  const repeat = await request(itemPath, {
    method: "POST",
    token: "test-user",
    body: {},
  });

  assert.equal(first.status, 201);
  assert.equal(repeat.status, 200);
  assert.deepEqual(first.json.data, { postId, isSaved: true });
  assert.deepEqual(repeat.json.data, first.json.data);
  assert.equal("created" in first.json.data, false);
  assert.equal(saved.size, 1);
  assert.equal(calls.save[0][0], userId);
  assert.equal(calls.save[0][1], postId);
  assertPrivate(first);
  assertPrivate(repeat);
});

test("two authenticated accounts have separate saved lists", async (t) => {
  const { request, calls } = await createFixture(t);

  await request(itemPath, { method: "POST", token: "test-user" });

  const other = await request(basePath, { token: "test-admin" });
  assert.equal(other.status, 200);
  assert.equal(other.json.data.total, 0);

  const own = await request(basePath, { token: "test-user" });
  assert.equal(own.json.data.total, 1);
  assert.equal(calls.list[0][0], adminId);
  assert.equal(calls.list[1][0], userId);
});

test("DELETE returns isSaved false even when repeated and preserves other accounts' links", async (t) => {
  const { request, saved, calls } = await createFixture(t);

  await request(itemPath, { method: "POST", token: "test-user" });
  await request(itemPath, { method: "POST", token: "test-admin" });

  for (let i = 0; i < 2; i++) {
    const result = await request(itemPath, { method: "DELETE", token: "test-user" });
    assert.equal(result.status, 200);
    assert.deepEqual(result.json.data, { postId, isSaved: false });
    assertPrivate(result);
  }

  assert.deepEqual([...saved], [`${adminId}:${postId}`]);
  assert.ok(calls.remove.every(([actor, id]) => actor === userId && id === postId));
});

test("rejects invalid or missing authenticated user before calling the service", async (t) => {
  const { request, calls } = await createFixture(t);

  for (const token of ["missing-user", "invalid-id"]) {
    const result = await request(basePath, { token });
    assert.equal(result.status, 401);
    assert.equal(result.json.code, "UNAUTHORIZED");
    assertPrivate(result);
  }

  const forbidden = await request(itemPath, { token: "invalid-role" });
  assert.equal(forbidden.status, 403);
  assert.equal(forbidden.json.code, "FORBIDDEN");
  assertPrivate(forbidden);
  assert.equal(calls.list.length + calls.status.length, 0);
});

test("forwards validation errors using the shared error envelope", async (t) => {
  const { request } = await createFixture(t);

  const checks = [
    [`${basePath}?limit=51`, { method: "GET" }, "limit"],
    [`${basePath}/invalid`, { method: "GET" }, "postId"],
    [`${basePath}/invalid`, { method: "POST" }, "postId"],
    [`${basePath}/invalid`, { method: "DELETE" }, "postId"],
    [`${basePath}?userId=${adminId}`, { method: "GET" }, "userId"],
    [itemPath, { method: "POST", body: { userId: adminId } }, "userId"],
    [itemPath, { method: "DELETE", body: { userId: adminId } }, "userId"],
  ];

  for (const [path, options, field] of checks) {
    const result = await request(path, { ...options, token: "test-user" });
    assert.equal(result.status, 400);
    assert.equal(result.json.success, false);
    assert.equal(result.json.code, "VALIDATION_ERROR");
    assert.equal(result.json.data, null);
    assert.ok(result.json.errors.some((error) => error.field === field));
    assertPrivate(result);
  }
});

test("passes only the authenticated user to mutations even with a spoofed body", async (t) => {
  const { request, calls, saved } = await createFixture(t);
  const body = { userId: adminId };

  for (const method of ["POST", "DELETE"]) {
    const result = await request(itemPath, { method, token: "test-user", body });
    assert.equal(result.status, 400);
  }

  assert.deepEqual(calls.save[0], [userId, postId, body]);
  assert.deepEqual(calls.remove[0], [userId, postId, body]);
  assert.equal(saved.size, 0);
});

test("forwards not found errors for unavailable posts", async (t) => {
  const notFound = () => {
    throw new TestAppError(404, "NOT_FOUND", "Không tìm thấy bài đăng.");
  };

  const { request } = await createFixture(t, {
    overrides: { getSavedPostStatus: notFound, savePost: notFound },
  });

  for (const method of ["GET", "POST"]) {
    const result = await request(itemPath, { method, token: "test-user" });
    assert.equal(result.status, 404);
    assert.equal(result.json.code, "NOT_FOUND");
    assert.equal(result.json.data, null);
    assertPrivate(result);
  }
});

test("forwards unexpected failures without exposing internal details", async (t) => {
  const failed = () => { throw new Error("Internal database detail"); };
  const { request } = await createFixture(t, {
    overrides: {
      listSavedPosts: failed,
      getSavedPostStatus: failed,
      savePost: failed,
      unsavePost: failed,
    },
  });

  for (const [method, path] of [
    ["GET", basePath],
    ["GET", itemPath],
    ["POST", itemPath],
    ["DELETE", itemPath],
  ]) {
    const result = await request(path, { method, token: "test-user" });
    assert.equal(result.status, 500);
    assert.equal(result.json.code, "INTERNAL_ERROR");
    assert.equal(result.json.data, null);
    assert.ok(!JSON.stringify(result.json).includes("Internal database detail"));
    assertPrivate(result);
  }
});

test("requires real auth and shared helpers as dependencies", () => {
  assert.throws(() => createSavedPostRouter(), /requireAuth/);
  assert.throws(
    () => createSavedPostRouter({ requireAuth() {}, AppError: TestAppError }),
    /success helper/,
  );
  assert.throws(
    () => createSavedPostRouter({
      requireAuth() {},
      AppError: TestAppError,
      success,
      savedPostService: {},
    }),
    /SavedPost service/,
  );
});
