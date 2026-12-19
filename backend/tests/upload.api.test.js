import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { readFileSync } from "node:fs";

import express from "express";

import {
  createUploadRouter,
} from "../src/routes/upload.routes.js";

import {
  MAX_IMAGE_SIZE,
} from "../src/validators/upload.validator.js";

// ============================================
// 1. DỮ LIỆU KIỂM THỬ
// ============================================

const OWNER_ID = "100000000000000000000001";
const MEMBER_ID = "100000000000000000000002";
const OTHER_ID = "100000000000000000000003";

const IMAGE_ID = "400000000000000000000001";
const ATTACHED_ID = "400000000000000000000002";

const JPEG = readFileSync(
  new URL(
    "../../frontend/public/images/pets/cat_01.jpg",
    import.meta.url
  )
);

const SIGNED_ACCESS = {
  url: "https://example.com/signed-chat-image",
  expiresAt: "2026-12-19T12:05:00.000Z",
};

// ============================================
// 2. SHARED MODULES GIẢ LẬP
// ============================================

// Chỉ sử dụng trong test.
class AppError extends Error {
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
  status = 200
) {
  return res.status(status).json({
    success: true,
    data,
    message,
  });
}

function requireAuth(req, res, next) {
  const users = {
    "Bearer owner-token": OWNER_ID,
    "Bearer member-token": MEMBER_ID,
    "Bearer other-token": OTHER_ID,
  };

  const userId = users[req.headers.authorization];

  if (!userId) {
    return next(
      new AppError(
        401,
        "UNAUTHORIZED",
        "Vui lòng đăng nhập."
      )
    );
  }

  req.user = {
    id: userId,
    role: "user",
  };

  return next();
}

function errorMiddleware(error, req, res, next) {
  const status = error instanceof AppError
    ? error.status
    : 500;

  return res.status(status).json({
    success: false,
    data: null,

    message: status >= 500
      ? "Lỗi hệ thống."
      : error.message,

    code: status >= 500
      ? "INTERNAL_ERROR"
      : error.code,

    errors: status >= 500
      ? []
      : error.errors ?? [],
  });
}

// ============================================
// 3. UPLOAD SERVICE GIẢ LẬP
// ============================================

function createMockUploadService({
  failUpload = false,
} = {}) {
  const calls = {
    create: [],
    access: [],
    delete: [],
  };

  function validateImageId(imageId) {
    if (!/^[0-9a-fA-F]{24}$/.test(imageId)) {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        "ID ảnh không hợp lệ."
      );
    }
  }

  const service = {
    async createPendingUpload({
      userId,
      purpose,
      buffer,
    }) {
      calls.create.push({
        userId,
        purpose,
        buffer,
      });

      if (failUpload) {
        throw new Error(
          "Internal upload provider error"
        );
      }

      return {
        imageId: IMAGE_ID,

        publicId: `pawhome/${purpose}/test-image`,

        url: purpose === "chat"
          ? null
          : "https://example.com/test-image.jpg",

        purpose,
        format: "jpg",
        size: buffer.length,
        width: 640,
        height: 480,
        status: "pending",
      };
    },

    async getImageAccess({
      imageId,
      userId,
    }) {
      calls.access.push({
        imageId,
        userId,
      });

      validateImageId(imageId);

      if (
        imageId !== IMAGE_ID ||
        userId === OTHER_ID
      ) {
        throw new AppError(
          404,
          "NOT_FOUND",
          "Không tìm thấy ảnh."
        );
      }

      return SIGNED_ACCESS;
    },

    async deletePendingImage({
      imageId,
      userId,
    }) {
      calls.delete.push({
        imageId,
        userId,
      });

      validateImageId(imageId);

      if (userId !== OWNER_ID) {
        throw new AppError(
          403,
          "FORBIDDEN",
          "Bạn không có quyền xóa ảnh này."
        );
      }

      if (imageId === ATTACHED_ID) {
        throw new AppError(
          409,
          "UPLOAD_NOT_AVAILABLE",
          "Ảnh không khả dụng."
        );
      }

      if (imageId !== IMAGE_ID) {
        throw new AppError(
          404,
          "NOT_FOUND",
          "Không tìm thấy ảnh."
        );
      }

      return {
        imageId,
        status: "deleted",
      };
    },
  };

  return {
    service,
    calls,
  };
}

// ============================================
// 4. KHỞI TẠO EXPRESS TEST SERVER
// ============================================

async function withApi(run, options = {}) {
  const {
    service,
    calls,
  } = createMockUploadService(options);

  const app = express();

  app.use(express.json());

  app.use(
    "/api/uploads",
    createUploadRouter({
      requireAuth,
      AppError,
      success,
      uploadService: service,
    })
  );

  app.use(errorMiddleware);

  const server = app.listen(0, "127.0.0.1");

  await once(server, "listening");

  const port = server.address().port;

  async function request(path, {
    method = "GET",
    token = "owner-token",
    body,
    headers = {},
  } = {}) {
    const requestHeaders = {
      ...headers,
    };

    if (token) {
      requestHeaders.Authorization =
        `Bearer ${token}`;
    }

    const response = await fetch(
      `http://127.0.0.1:${port}/api/uploads${path}`,
      {
        method,
        headers: requestHeaders,
        body,
      }
    );

    return {
      status: response.status,
      headers: response.headers,
      body: await response.json(),
    };
  }

  try {
    await run({
      request,
      calls,
    });

  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => {
        if (error) {
          reject(error);
        } else {
          resolve();
        }
      });
    });
  }
}

// ============================================
// 5. TẠO MULTIPART FORM DATA
// ============================================

function createImageForm({
  purpose = "post",
  buffer = JPEG,
  mime = "image/jpeg",
  includeImage = true,
  includePurpose = true,
  extraFields = {},
} = {}) {
  const form = new FormData();

  if (includeImage) {
    form.append(
      "image",
      new Blob([buffer], {
        type: mime,
      }),
      "test-image.jpg"
    );
  }

  if (includePurpose) {
    form.append(
      "purpose",
      purpose
    );
  }

  for (const [key, value] of Object.entries(extraFields)) {
    form.append(key, value);
  }

  return form;
}

function assertFailure(result, status, code) {
  assert.equal(result.status, status);
  assert.equal(result.body.success, false);
  assert.equal(result.body.data, null);
  assert.equal(result.body.code, code);

  assert.ok(
    Array.isArray(result.body.errors)
  );
}

// ============================================
// 6. KIỂM THỬ AUTH
// ============================================

test("Khach khong duoc su dung Upload API", async () => {
  await withApi(async ({ request, calls }) => {
    const requests = [
      {
        path: "/image",
        method: "POST",
        body: "{}",
        headers: {
          "Content-Type": "application/json",
        },
      },
      {
        path: `/${IMAGE_ID}/access`,
        method: "GET",
      },
      {
        path: `/${IMAGE_ID}`,
        method: "DELETE",
      },
    ];

    for (const options of requests) {
      const result = await request(options.path, {
        ...options,
        token: null,
      });

      assertFailure(
        result,
        401,
        "UNAUTHORIZED"
      );
    }

    assert.equal(calls.create.length, 0);
    assert.equal(calls.access.length, 0);
    assert.equal(calls.delete.length, 0);
  });
});

// ============================================
// 7. KIỂM THỬ POST /image
// ============================================

test("Upload anh bai dang tra ve 201", async () => {
  await withApi(async ({ request, calls }) => {
    const result = await request("/image", {
      method: "POST",
      body: createImageForm(),
    });

    assert.equal(result.status, 201);
    assert.equal(result.body.success, true);

    assert.equal(
      result.body.data.imageId,
      IMAGE_ID
    );

    assert.equal(
      result.body.data.status,
      "pending"
    );

    assert.equal(
      result.body.data.purpose,
      "post"
    );

    assert.equal(calls.create.length, 1);

    assert.equal(
      calls.create[0].userId,
      OWNER_ID
    );

    assert.equal(
      calls.create[0].purpose,
      "post"
    );

    assert.ok(
      calls.create[0].buffer.equals(JPEG)
    );
  });
});

test("Upload anh avatar va chat", async () => {
  await withApi(async ({ request }) => {
    for (const purpose of ["avatar", "chat"]) {
      const result = await request("/image", {
        method: "POST",
        body: createImageForm({
          purpose,
        }),
      });

      assert.equal(result.status, 201);

      assert.equal(
        result.body.data.purpose,
        purpose
      );

      if (purpose === "chat") {
        assert.equal(
          result.body.data.url,
          null
        );
      } else {
        assert.equal(
          typeof result.body.data.url,
          "string"
        );
      }
    }
  });
});

test("Purpose khong hop le tra ve 400", async () => {
  await withApi(async ({ request, calls }) => {
    const result = await request("/image", {
      method: "POST",
      body: createImageForm({
        purpose: "unknown",
      }),
    });

    assertFailure(
      result,
      400,
      "VALIDATION_ERROR"
    );

    assert.equal(calls.create.length, 0);
  });
});

test("Thieu purpose tra ve 400", async () => {
  await withApi(async ({ request, calls }) => {
    const result = await request("/image", {
      method: "POST",
      body: createImageForm({
        includePurpose: false,
      }),
    });

    assertFailure(
      result,
      400,
      "VALIDATION_ERROR"
    );

    assert.equal(calls.create.length, 0);
  });
});

test("Thieu file anh tra ve 400", async () => {
  await withApi(async ({ request, calls }) => {
    const result = await request("/image", {
      method: "POST",
      body: createImageForm({
        includeImage: false,
      }),
    });

    assertFailure(
      result,
      400,
      "VALIDATION_ERROR"
    );

    assert.equal(calls.create.length, 0);
  });
});

test("Khong duoc truyen userId trong multipart", async () => {
  await withApi(async ({ request, calls }) => {
    const result = await request("/image", {
      method: "POST",
      body: createImageForm({
        extraFields: {
          userId: OTHER_ID,
        },
      }),
    });

    assertFailure(
      result,
      400,
      "VALIDATION_ERROR"
    );

    assert.equal(calls.create.length, 0);
  });
});

test("Tu choi file gia mao MIME type", async () => {
  await withApi(async ({ request, calls }) => {
    const result = await request("/image", {
      method: "POST",
      body: createImageForm({
        buffer: Buffer.from("%PDF-1.7"),
        mime: "image/jpeg",
      }),
    });

    assertFailure(
      result,
      400,
      "VALIDATION_ERROR"
    );

    assert.equal(calls.create.length, 0);
  });
});

test("Anh vuot 5 MB tra ve 413", async () => {
  await withApi(async ({ request, calls }) => {
    const buffer = Buffer.alloc(
      MAX_IMAGE_SIZE + 1
    );

    JPEG.copy(buffer);

    const result = await request("/image", {
      method: "POST",
      body: createImageForm({
        buffer,
      }),
    });

    assertFailure(
      result,
      413,
      "FILE_TOO_LARGE"
    );

    assert.equal(calls.create.length, 0);
  });
});

// ============================================
// 8. KIỂM THỬ GET /:id/access
// ============================================

test("Cap URL anh chat va khong cache chung", async () => {
  await withApi(async ({ request, calls }) => {
    const result = await request(
      `/${IMAGE_ID}/access?userId=${OTHER_ID}`,
      {
        token: "member-token",
      }
    );

    assert.equal(result.status, 200);
    assert.equal(result.body.success, true);

    assert.deepEqual(
      result.body.data,
      SIGNED_ACCESS
    );

    assert.deepEqual(calls.access, [
      {
        imageId: IMAGE_ID,
        userId: MEMBER_ID,
      },
    ]);

    const cacheControl =
      result.headers.get("cache-control");

    assert.ok(
      cacheControl.includes("private")
    );

    assert.ok(
      cacheControl.includes("no-store")
    );
  });
});

test("Nguoi ngoai khong duoc cap URL anh chat", async () => {
  await withApi(async ({ request }) => {
    const result = await request(
      `/${IMAGE_ID}/access`,
      {
        token: "other-token",
      }
    );

    assertFailure(
      result,
      404,
      "NOT_FOUND"
    );

    assert.ok(
      result.headers
        .get("cache-control")
        .includes("no-store")
    );
  });
});

// ============================================
// 9. KIỂM THỬ DELETE /:id
// ============================================

test("Chu upload xoa anh pending tra ve 200", async () => {
  await withApi(async ({ request, calls }) => {
    const result = await request(
      `/${IMAGE_ID}`,
      {
        method: "DELETE",
      }
    );

    assert.equal(result.status, 200);
    assert.equal(result.body.success, true);

    assert.deepEqual(result.body.data, {
      imageId: IMAGE_ID,
      status: "deleted",
    });

    assert.deepEqual(calls.delete, [
      {
        imageId: IMAGE_ID,
        userId: OWNER_ID,
      },
    ]);
  });
});

test("Xoa anh cua nguoi khac tra ve 403", async () => {
  await withApi(async ({ request }) => {
    const result = await request(
      `/${IMAGE_ID}`,
      {
        method: "DELETE",
        token: "other-token",
      }
    );

    assertFailure(
      result,
      403,
      "FORBIDDEN"
    );
  });
});

test("Khong duoc xoa truc tiep anh attached", async () => {
  await withApi(async ({ request }) => {
    const result = await request(
      `/${ATTACHED_ID}`,
      {
        method: "DELETE",
      }
    );

    assertFailure(
      result,
      409,
      "UPLOAD_NOT_AVAILABLE"
    );
  });
});

// ============================================
// 10. KIỂM THỬ LỖI
// ============================================

test("GET va DELETE voi ID sai tra ve 400", async () => {
  await withApi(async ({ request }) => {
    const access = await request(
      "/invalid-id/access"
    );

    assertFailure(
      access,
      400,
      "VALIDATION_ERROR"
    );

    const deleted = await request(
      "/invalid-id",
      {
        method: "DELETE",
      }
    );

    assertFailure(
      deleted,
      400,
      "VALIDATION_ERROR"
    );
  });
});

test("Loi he thong tra ve 500 va khong lo thong tin", async () => {
  await withApi(
    async ({ request, calls }) => {
      const result = await request("/image", {
        method: "POST",
        body: createImageForm(),
      });

      assertFailure(
        result,
        500,
        "INTERNAL_ERROR"
      );

      assert.equal(
        result.body.message,
        "Lỗi hệ thống."
      );

      assert.equal(
        result.body.stack,
        undefined
      );

      assert.ok(
        !JSON.stringify(result.body).includes(
          "Internal upload provider error"
        )
      );

      assert.equal(calls.create.length, 1);
    },
    {
      failUpload: true,
    }
  );
});