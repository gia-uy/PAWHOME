import {
  test,
  beforeEach,
  afterEach,
} from "node:test";

import assert from "node:assert/strict";

import {
  commentProxy,
} from "../src/lib/commentProxy.ts";

const ID = "740000000000000000000001";
const originalApiUrl = process.env.API_URL;

beforeEach(() => {
  process.env.API_URL = "http://localhost:5001";
});

afterEach(() => {
  if (originalApiUrl === undefined) {
    delete process.env.API_URL;
  } else {
    process.env.API_URL = originalApiUrl;
  }
});

function request(method = "GET", options = {}) {
  return new Request(
    `http://localhost:3000/api/comments/${ID}?page=1&limit=12`,
    {
      method,
      ...options,
    },
  );
}

function success(data = {}) {
  return Response.json({
    success: true,
    data,
    message: "Thành công",
  });
}

test("Public GET forwards replies and pagination", async (t) => {
  const fetchMock = t.mock.method(
    globalThis,
    "fetch",
    async (url, options) => {
      assert.equal(
        url.toString(),
        `http://localhost:5001/api/comments/${ID}/replies?page=1&limit=12`,
      );

      assert.equal(options.method, "GET");
      assert.equal(options.cache, "no-store");

      return success({ items: [] });
    },
  );

  const response = await commentProxy(
    request(),
    [ID, "replies"],
  );

  assert.equal(response.status, 200);
  assert.equal((await response.json()).success, true);
  assert.equal(fetchMock.mock.callCount(), 1);
});

test("PATCH forwards authorization and content", async (t) => {
  t.mock.method(
    globalThis,
    "fetch",
    async (url, options) => {
      assert.equal(
        url.pathname,
        `/api/comments/${ID}`,
      );

      assert.equal(options.method, "PATCH");

      assert.equal(
        options.headers.Authorization,
        "Bearer test-token",
      );

      assert.deepEqual(
        JSON.parse(options.body),
        { content: "Bình luận đã sửa" },
      );

      return success();
    },
  );

  const response = await commentProxy(
    request("PATCH", {
      headers: {
        Authorization: "Bearer test-token",
      },
      body: JSON.stringify({
        content: "Bình luận đã sửa",
      }),
    }),
    [ID],
  );

  assert.equal(response.status, 200);
});

test("DELETE forwards authorization without body", async (t) => {
  t.mock.method(
    globalThis,
    "fetch",
    async (url, options) => {
      assert.equal(
        url.pathname,
        `/api/comments/${ID}`,
      );

      assert.equal(options.method, "DELETE");

      assert.equal(
        options.headers.Authorization,
        "Bearer test-token",
      );

      assert.equal(options.body, undefined);

      return success({
        commentId: ID,
        deleted: true,
        deletedCount: 1,
      });
    },
  );

  const response = await commentProxy(
    request("DELETE", {
      headers: {
        Authorization: "Bearer test-token",
      },
    }),
    [ID],
  );

  assert.equal(response.status, 200);
});

test("Rejects unauthenticated mutations", async (t) => {
  const fetchMock = t.mock.method(
    globalThis,
    "fetch",
    async () => {
      throw new Error("Unexpected request");
    },
  );

  for (const method of ["PATCH", "DELETE"]) {
    const response = await commentProxy(
      request(method),
      [ID],
    );

    assert.equal(response.status, 401);
  }

  assert.equal(fetchMock.mock.callCount(), 0);
});

test("Rejects invalid comment IDs and paths", async (t) => {
  const fetchMock = t.mock.method(
    globalThis,
    "fetch",
    async () => {
      throw new Error("Unexpected request");
    },
  );

  for (const path of [
    ["invalid", "replies"],
    [ID, "invalid"],
    [ID, "replies", "extra"],
  ]) {
    const response = await commentProxy(
      request(),
      path,
    );

    assert.equal(response.status, 400);
  }

  assert.equal(fetchMock.mock.callCount(), 0);
});

test("Rejects unsupported methods", async (t) => {
  const fetchMock = t.mock.method(
    globalThis,
    "fetch",
    async () => {
      throw new Error("Unexpected request");
    },
  );

  const response = await commentProxy(
    request("POST"),
    [ID, "replies"],
  );

  assert.equal(response.status, 405);
  assert.equal(fetchMock.mock.callCount(), 0);
});

test("Preserves backend business errors", async (t) => {
  t.mock.method(
    globalThis,
    "fetch",
    async () =>
      Response.json(
        {
          success: false,
          data: null,
          code: "FORBIDDEN",
          message: "Không có quyền.",
        },
        { status: 403 },
      ),
  );

  const response = await commentProxy(
    request("DELETE", {
      headers: {
        Authorization: "Bearer test-token",
      },
    }),
    [ID],
  );

  assert.equal(response.status, 403);

  assert.equal(
    (await response.json()).code,
    "FORBIDDEN",
  );
});

test("Handles missing API configuration", async () => {
  delete process.env.API_URL;

  const response = await commentProxy(
    request(),
    [ID, "replies"],
  );

  assert.equal(response.status, 503);
});

test("Handles backend network failure", async (t) => {
  t.mock.method(
    globalThis,
    "fetch",
    async () => {
      throw new Error("Connection failed");
    },
  );

  const response = await commentProxy(
    request(),
    [ID, "replies"],
  );

  assert.equal(response.status, 502);
});