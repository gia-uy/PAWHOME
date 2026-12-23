import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import axios, { AxiosError } from "axios";

// Resolve alias TypeScript khi chạy Node Test
const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "@/lib/apiClient") {
      return nextResolve(
        new URL(
          "../src/lib/apiClient.ts",
          import.meta.url
        ).href,
        context
      );
    }

    return nextResolve(specifier, context);
  },
});

const { createAdminContentService } = await import(
  "../src/services/adminContentService.ts"
);

hooks.deregister();

const POST_ID = "300000000000000000000001";
const COMMENT_ID = "400000000000000000000001";
const AUTHOR_ID = "100000000000000000000001";

// Tao response fixture
function success(data) {
  return {
    success: true,
    data,
    message: "OK",
  };
}

function failure(code, message = "Error") {
  return {
    success: false,
    data: null,
    code,
    message,
    errors: [],
  };
}

function emptyPage() {
  return {
    items: [],
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 0,
  };
}

// Axios adapter de kiem thu ma khong goi mang that
function createFixture({
  response = success(emptyPage()),
  status = 200,
  networkError = false,
} = {}) {
  const calls = [];

  const client = axios.create({
    adapter: async (config) => {
      calls.push(config);

      if (networkError) {
        throw new AxiosError(
          "Network error",
          "ERR_NETWORK",
          config
        );
      }

      const result = {
        data: response,
        status,
        statusText: String(status),
        headers: {},
        config,
      };

      if (status >= 400) {
        throw new AxiosError(
          "Request failed",
          "ERR_BAD_REQUEST",
          config,
          undefined,
          result
        );
      }

      return result;
    },
  });

  return {
    service: createAdminContentService(client),
    calls,
  };
}

// 1. Danh sach bai dang
test("Admin posts use correct endpoint and filters", async () => {
  const { service, calls } = createFixture();

  const query = {
    keyword: "cat",
    type: "lost",
    status: "active",
    visibility: "hidden",
    page: 2,
    limit: 5,
  };

  const controller = new AbortController();

  const result = await service.listPosts(
    query,
    controller.signal
  );

  assert.equal(result.success, true);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].method, "get");
  assert.equal(calls[0].url, "/admin/posts");
  assert.deepEqual(calls[0].params, query);
  assert.equal(calls[0].signal, controller.signal);
});

// 2. An bai dang
test("Admin visibility sends only isHidden", async () => {
  const { service, calls } = createFixture({
    response: success({
      _id: POST_ID,
      isHidden: true,
      deletedAt: null,
    }),
  });

  const result = await service.updatePostVisibility(
    POST_ID,
    {
      isHidden: true,
      role: "admin",
      title: "Unexpected field",
    }
  );

  assert.equal(result.success, true);
  assert.equal(calls[0].method, "patch");

  assert.equal(
    calls[0].url,
    `/admin/posts/${POST_ID}/visibility`
  );

  assert.deepEqual(
    JSON.parse(calls[0].data),
    { isHidden: true }
  );
});

// 3. Bo an bai dang
test("Admin can send false to restore visibility", async () => {
  const { service, calls } = createFixture({
    response: success({
      _id: POST_ID,
      isHidden: false,
      deletedAt: null,
    }),
  });

  const result = await service.updatePostVisibility(
    POST_ID,
    { isHidden: false }
  );

  assert.equal(result.success, true);

  assert.deepEqual(
    JSON.parse(calls[0].data),
    { isHidden: false }
  );
});

// 4. Xoa mem bai dang
test("Admin post deletion uses contract endpoint", async () => {
  const data = {
    postId: POST_ID,
    deleted: true,
  };

  const { service, calls } = createFixture({
    response: success(data),
  });

  const result = await service.deletePost(POST_ID);

  assert.equal(result.success, true);
  assert.deepEqual(result.data, data);
  assert.equal(calls[0].method, "delete");

  assert.equal(
    calls[0].url,
    `/admin/posts/${POST_ID}`
  );
});

// 5. Danh sach binh luan
test("Admin comments forward search and ID filters", async () => {
  const { service, calls } = createFixture();

  const query = {
    keyword: "cat",
    postId: POST_ID,
    authorId: AUTHOR_ID,
    page: 1,
    limit: 5,
  };

  const controller = new AbortController();

  const result = await service.listComments(
    query,
    controller.signal
  );

  assert.equal(result.success, true);
  assert.equal(calls[0].method, "get");
  assert.equal(calls[0].url, "/admin/comments");
  assert.deepEqual(calls[0].params, query);
  assert.equal(calls[0].signal, controller.signal);
});

// 6. Xoa binh luan
test("Admin comment deletion preserves deletedCount", async () => {
  const data = {
    commentId: COMMENT_ID,
    deleted: true,
    deletedCount: 3,
  };

  const { service, calls } = createFixture({
    response: success(data),
  });

  const result = await service.deleteComment(COMMENT_ID);

  assert.equal(result.success, true);
  assert.deepEqual(result.data, data);
  assert.equal(calls[0].method, "delete");

  assert.equal(
    calls[0].url,
    `/admin/comments/${COMMENT_ID}`
  );
});

// 7. ID khong hop le
test("Invalid IDs are rejected without API requests", async () => {
  const { service, calls } = createFixture();

  const results = [
    await service.deletePost("invalid-id"),
    await service.deleteComment("invalid-id"),
    await service.updatePostVisibility(
      "invalid-id",
      { isHidden: true }
    ),
  ];

  for (const result of results) {
    assert.equal(result.success, false);
    assert.equal(result.code, "VALIDATION_ERROR");
  }

  assert.equal(calls.length, 0);
});

// 8. Payload khong hop le
test("Visibility rejects non-boolean payload", async () => {
  const { service, calls } = createFixture();

  const result = await service.updatePostVisibility(
    POST_ID,
    { isHidden: "true" }
  );

  assert.equal(result.success, false);
  assert.equal(result.code, "VALIDATION_ERROR");
  assert.equal(calls.length, 0);
});

// 9. Chuan hoa ObjectId
test("Mutation normalizes uppercase ObjectId", async () => {
  const id = "ABCDEF1234567890ABCDEF12";

  const { service, calls } = createFixture();

  await service.deletePost(id);

  assert.equal(
    calls[0].url,
    `/admin/posts/${id.toLowerCase()}`
  );
});

// 10. Loi quyen truy cap va khong tim thay
test("Admin service preserves backend business errors", async () => {
  const cases = [
    [401, "UNAUTHORIZED"],
    [403, "FORBIDDEN"],
    [404, "NOT_FOUND"],
  ];

  for (const [status, code] of cases) {
    const response = failure(code);

    const { service } = createFixture({
      response,
      status,
    });

    const result = await service.listPosts();

    assert.deepEqual(result, response);
  }
});

// 11. Loi mang
test("Network failure returns NETWORK_ERROR", async () => {
  const { service } = createFixture({
    networkError: true,
  });

  const result = await service.listComments();

  assert.equal(result.success, false);
  assert.equal(result.data, null);
  assert.equal(result.code, "NETWORK_ERROR");
});

// 12. Phan hoi sai cau truc
test("Malformed API response returns INTERNAL_ERROR", async () => {
  const { service } = createFixture({
    response: {
      unexpected: true,
    },
  });

  const result = await service.listPosts();

  assert.equal(result.success, false);
  assert.equal(result.data, null);
  assert.equal(result.code, "INTERNAL_ERROR");
});

// 13. Chuan hoa errors
test("Missing errors array is normalized", async () => {
  const { service } = createFixture({
    status: 403,
    response: {
      success: false,
      data: null,
      code: "FORBIDDEN",
      message: "Forbidden",
    },
  });

  const result = await service.listPosts();

  assert.equal(result.success, false);
  assert.equal(result.code, "FORBIDDEN");
  assert.deepEqual(result.errors, []);
});