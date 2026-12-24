import test from "node:test";
import assert from "node:assert/strict";

import {
  savedPostProxy,
} from "../src/lib/savedPostProxy.ts";

const BASE = "http://127.0.0.1:5001";
const POST_ID = "710000000000000000000001";

function configure(t, value = BASE) {
  const previous = process.env.API_URL;

  if (value === null) {
    delete process.env.API_URL;
  } else {
    process.env.API_URL = value;
  }

  t.after(() => {
    if (previous === undefined) {
      delete process.env.API_URL;
    } else {
      process.env.API_URL = previous;
    }
  });
}

function request(path = "", method = "GET", auth = true) {
  return new Request(
    `http://localhost:3000/api/saved-posts${path}`,
    {
      method,
      headers: auth
        ? { Authorization: "Bearer test-token" }
        : {},
    },
  );
}

test("Saved proxy rejects unauthenticated requests", async (t) => {
  configure(t);

  const fetchMock = t.mock.method(
    globalThis,
    "fetch",
    async () => {
      throw new Error("Unexpected backend request");
    },
  );

  const response = await savedPostProxy(
    request("", "GET", false),
  );

  assert.equal(response.status, 401);
  assert.equal(fetchMock.mock.callCount(), 0);
});

test("Saved proxy validates post IDs", async (t) => {
  configure(t);

  const response = await savedPostProxy(
    request("/invalid"),
    "invalid",
  );

  assert.equal(response.status, 400);
});

test("Saved proxy rejects unsupported methods", async (t) => {
  configure(t);

  const response = await savedPostProxy(
    request(`/${POST_ID}`, "PATCH"),
    POST_ID,
  );

  assert.equal(response.status, 405);
});

test("Saved proxy forwards list query and authorization", async (t) => {
  configure(t);

  t.mock.method(
    globalThis,
    "fetch",
    async (url, options) => {
      assert.equal(
        String(url),
        `${BASE}/api/saved-posts?page=2&limit=12`,
      );

      assert.equal(options.method, "GET");

      assert.equal(
        options.headers.Authorization,
        "Bearer test-token",
      );

      assert.equal(options.cache, "no-store");

      return Response.json({
        success: true,
        data: {
          items: [],
          page: 2,
          limit: 12,
          total: 0,
          totalPages: 0,
        },
      });
    },
  );

  const response = await savedPostProxy(
    request("?page=2&limit=12"),
  );

  assert.equal(response.status, 200);

  assert.equal(
    response.headers.get("Cache-Control"),
    "no-store",
  );

  assert.equal(
    (await response.json()).success,
    true,
  );
});

test("Saved proxy forwards status, save and unsave operations", async (t) => {
  configure(t);

  const receivedMethods = [];

  t.mock.method(
    globalThis,
    "fetch",
    async (url, options) => {
      assert.equal(
        String(url),
        `${BASE}/api/saved-posts/${POST_ID}`,
      );

      receivedMethods.push(options.method);

      return Response.json({
        success: true,
        data: {
          postId: POST_ID,
          isSaved: options.method !== "DELETE",
        },
      });
    },
  );

  for (const method of ["GET", "POST", "DELETE"]) {
    const response = await savedPostProxy(
      request(`/${POST_ID}`, method),
      POST_ID,
    );

    assert.equal(response.status, 200);
  }

  assert.deepEqual(
    receivedMethods,
    ["GET", "POST", "DELETE"],
  );
});

test("Saved proxy preserves backend authentication errors", async (t) => {
  configure(t);

  const body = {
    success: false,
    data: null,
    message: "Phiên đăng nhập hết hạn.",
    code: "TOKEN_EXPIRED",
    errors: [],
  };

  t.mock.method(
    globalThis,
    "fetch",
    async () => Response.json(body, {
      status: 401,
    }),
  );

  const response = await savedPostProxy(
    request(),
  );

  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), body);
});

test("Saved proxy handles backend connection failure", async (t) => {
  configure(t);

  t.mock.method(
    globalThis,
    "fetch",
    async () => {
      throw new Error("Connection failed");
    },
  );

  const response = await savedPostProxy(
    request(),
  );

  assert.equal(response.status, 502);
});

test("Saved proxy handles missing API configuration", async (t) => {
  configure(t, null);

  const response = await savedPostProxy(
    request(),
  );

  assert.equal(response.status, 503);
});