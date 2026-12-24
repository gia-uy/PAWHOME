import test, {
  beforeEach,
  afterEach,
} from "node:test";

import assert from "node:assert/strict";

import {
  adminContentProxy,
} from "../src/lib/adminContentProxy.ts";

const BASE = "http://127.0.0.1:5001";
const ID = "507f1f77bcf86cd799439011";
const TOKEN = "Bearer test-access-token";

const originalFetch = globalThis.fetch;
const originalApiUrl = process.env.API_URL;

beforeEach(() => {
  process.env.API_URL = BASE;

  globalThis.fetch = async () => {
    throw new Error("Unexpected API request");
  };
});

afterEach(() => {
  globalThis.fetch = originalFetch;

  if (originalApiUrl === undefined) {
    delete process.env.API_URL;
  } else {
    process.env.API_URL = originalApiUrl;
  }
});

function makeRequest(
  method,
  path,
  {
    authorization = TOKEN,
    body,
  } = {}
) {
  const headers = {};

  if (authorization !== null) {
    headers.Authorization = authorization;
  }

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  return new Request(
    `http://localhost:3000${path}`,
    {
      method,
      headers,
      body,
    }
  );
}

const successBody = {
  success: true,
  data: {},
  message: "OK",
};

// 1-5. Kiểm tra đủ 5 endpoint trong hợp đồng.
const cases = [
  {
    name: "Proxy forwards admin post list and filters",
    method: "GET",
    resource: "posts",
    path: "/api/admin/posts?keyword=meo&page=2&limit=5",
  },
  {
    name: "Proxy forwards post visibility update",
    method: "PATCH",
    resource: "posts",
    id: ID.toUpperCase(),
    visibility: true,
    path: `/api/admin/posts/${ID}/visibility`,
    body: JSON.stringify({ isHidden: false }),
  },
  {
    name: "Proxy forwards admin post deletion",
    method: "DELETE",
    resource: "posts",
    id: ID,
    path: `/api/admin/posts/${ID}`,
  },
  {
    name: "Proxy forwards comment list and filters",
    method: "GET",
    resource: "comments",
    path: `/api/admin/comments?postId=${ID}&page=1`,
  },
  {
    name: "Proxy forwards admin comment deletion",
    method: "DELETE",
    resource: "comments",
    id: ID,
    path: `/api/admin/comments/${ID}`,
  },
];

for (const item of cases) {
  test(item.name, async () => {
    let calls = 0;

    globalThis.fetch = async (url, options) => {
      calls++;

      assert.equal(
        String(url),
        BASE + item.path
      );

      assert.equal(options.method, item.method);

      assert.equal(
        options.headers.Authorization,
        TOKEN
      );

      assert.equal(options.cache, "no-store");
      assert.equal(options.body, item.body);

      return Response.json(successBody);
    };

    const result = await adminContentProxy(
      makeRequest(
        item.method,
        item.path,
        { body: item.body }
      ),
      item.resource,
      item.id,
      item.visibility
    );

    assert.equal(calls, 1);
    assert.equal(result.status, 200);

    assert.equal(
      result.headers.get("cache-control"),
      "no-store"
    );

    assert.deepEqual(
      await result.json(),
      successBody
    );
  });
}

// 6. Không cho request thiếu token hoặc token sai định dạng.
test("Proxy rejects missing or malformed authorization", async () => {
  for (const authorization of [
    null,
    "Bearer ",
    "invalid-token",
  ]) {
    const result = await adminContentProxy(
      makeRequest(
        "GET",
        "/api/admin/posts",
        { authorization }
      ),
      "posts"
    );

    assert.equal(result.status, 401);

    assert.equal(
      (await result.json()).code,
      "UNAUTHORIZED"
    );
  }
});

// 7. ID sai không được chuyển tiếp.
test("Proxy rejects invalid ObjectId", async () => {
  const result = await adminContentProxy(
    makeRequest(
      "DELETE",
      "/api/admin/posts/invalid"
    ),
    "posts",
    "invalid"
  );

  assert.equal(result.status, 400);

  assert.equal(
    (await result.json()).code,
    "VALIDATION_ERROR"
  );
});

// 8. Không cho phép thao tác ngoài hợp đồng.
test("Proxy rejects unsupported methods", async () => {
  const result = await adminContentProxy(
    makeRequest(
      "PATCH",
      `/api/admin/comments/${ID}`,
      {
        body: JSON.stringify({
          content: "Edited",
        }),
      }
    ),
    "comments",
    ID
  );

  assert.equal(result.status, 405);
});

// 9-10. Giữ nguyên lỗi phân quyền và token từ Backend.
for (const item of [
  { status: 401, code: "TOKEN_EXPIRED" },
  { status: 403, code: "FORBIDDEN" },
]) {
  test(`Proxy preserves ${item.code}`, async () => {
    const backendError = {
      success: false,
      data: null,
      code: item.code,
      message: "Request rejected",
      errors: [],
    };

    globalThis.fetch = async () =>
      Response.json(
        backendError,
        { status: item.status }
      );

    const result = await adminContentProxy(
      makeRequest(
        "GET",
        "/api/admin/posts"
      ),
      "posts"
    );

    assert.equal(result.status, item.status);

    assert.deepEqual(
      await result.json(),
      backendError
    );
  });
}

// 11. Giữ nguyên lỗi validation từ Backend.
test("Proxy preserves backend validation errors", async () => {
  const backendError = {
    success: false,
    data: null,
    code: "VALIDATION_ERROR",
    message: "Invalid payload",
    errors: [
      {
        field: "isHidden",
        message: "Must be boolean",
      },
    ],
  };

  globalThis.fetch = async () =>
    Response.json(
      backendError,
      { status: 400 }
    );

  const result = await adminContentProxy(
    makeRequest(
      "PATCH",
      `/api/admin/posts/${ID}/visibility`,
      {
        body: JSON.stringify({
          isHidden: "true",
        }),
      }
    ),
    "posts",
    ID,
    true
  );

  assert.equal(result.status, 400);

  assert.deepEqual(
    await result.json(),
    backendError
  );
});

// 12. API_URL chưa được cấu hình.
test("Proxy handles missing API URL", async () => {
  delete process.env.API_URL;

  const result = await adminContentProxy(
    makeRequest(
      "GET",
      "/api/admin/posts"
    ),
    "posts"
  );

  assert.equal(result.status, 503);

  assert.equal(
    (await result.json()).code,
    "SERVICE_UNAVAILABLE"
  );
});

// 13. Backend không kết nối được.
test("Proxy handles upstream network failure", async () => {
  globalThis.fetch = async () => {
    throw new Error("Connection failed");
  };

  const result = await adminContentProxy(
    makeRequest(
      "GET",
      "/api/admin/comments"
    ),
    "comments"
  );

  assert.equal(result.status, 502);

  assert.equal(
    (await result.json()).code,
    "SERVICE_UNAVAILABLE"
  );
});