import test from "node:test";
import assert from "node:assert/strict";

import {
  createUploadService,
} from "../src/services/upload.service.js";

// AppError giả lập dành riêng cho unit test.
class AppError extends Error {
  constructor(status, code, message, errors = []) {
    super(message);

    this.status = status;
    this.code = code;
    this.errors = errors;
  }
}

const IMAGE_ID = "400000000000000000000001";
const OWNER_ID = "100000000000000000000001";
const MEMBER_ID = "100000000000000000000002";
const OTHER_ID = "100000000000000000000003";

const DEFAULT_UPLOAD = {
  _id: IMAGE_ID,
  uploadedBy: OWNER_ID,
  purpose: "chat",
  status: "pending",
  publicId: "pawhome/chat/test-image",
  format: "jpg",
  url: null,
};

const SIGNED_ACCESS = {
  url: "https://example.com/signed-chat-image",
  expiresAt: "2026-12-19T12:05:00.000Z",
};

// Tạo môi trường kiểm thử độc lập.
function createFixture({
  upload = DEFAULT_UPLOAD,
  allowed = true,
  membershipConfigured = true,
  membershipError = null,
  cloudinaryError = null,
  readyState = 1,
} = {}) {
  const calls = {
    find: [],
    membership: [],
    sign: [],
  };

  const UploadModel = {
    db: {
      readyState,
    },

    findById(id) {
      calls.find.push(id);

      return {
        lean() {
          return this;
        },

        async exec() {
          return upload;
        },
      };
    },
  };

  const canAccessChatImage = membershipConfigured
    ? async (options) => {
        calls.membership.push(options);

        if (membershipError) {
          throw membershipError;
        }

        return allowed;
      }
    : undefined;

  const cloudinaryService = {
    async createChatImageAccess(options) {
      calls.sign.push(options);

      if (cloudinaryError) {
        throw cloudinaryError;
      }

      return SIGNED_ACCESS;
    },
  };

  const service = createUploadService({
    UploadModel,
    AppError,
    cloudinaryService,
    canAccessChatImage,
  });

  return {
    service,
    calls,
  };
}

// Kiểm tra trường hợp bị từ chối.
async function assertAccessDenied(fixture, options) {
  await assert.rejects(
    () => fixture.service.getImageAccess(options),
    {
      status: 404,
      code: "NOT_FOUND",
    }
  );

  // Không được tạo URL nếu không có quyền.
  assert.equal(fixture.calls.sign.length, 0);
}

// ============================================
// 1. ẢNH PENDING
// ============================================

test("Chu upload xem duoc anh pending", async () => {
  const fixture = createFixture();

  const result = await fixture.service.getImageAccess({
    imageId: IMAGE_ID,
    userId: OWNER_ID,
  });

  assert.deepEqual(result, SIGNED_ACCESS);

  assert.deepEqual(fixture.calls.find, [
    IMAGE_ID,
  ]);

  assert.equal(fixture.calls.membership.length, 0);

  assert.deepEqual(fixture.calls.sign, [
    {
      publicId: DEFAULT_UPLOAD.publicId,
      format: DEFAULT_UPLOAD.format,
    },
  ]);
});

test("Nguoi khac khong duoc xem anh pending", async () => {
  const fixture = createFixture({
    allowed: true,
  });

  await assertAccessDenied(fixture, {
    imageId: IMAGE_ID,
    userId: MEMBER_ID,
  });

  assert.equal(fixture.calls.membership.length, 0);
});

// ============================================
// 2. ẢNH ATTACHED
// ============================================

test("Thanh vien duoc xem anh chat attached", async () => {
  const fixture = createFixture({
    upload: {
      ...DEFAULT_UPLOAD,
      status: "attached",
    },
    allowed: true,
  });

  const result = await fixture.service.getImageAccess({
    imageId: IMAGE_ID,
    userId: MEMBER_ID,
  });

  assert.deepEqual(result, SIGNED_ACCESS);

  assert.deepEqual(fixture.calls.membership, [
    {
      imageId: IMAGE_ID,
      userId: MEMBER_ID,
    },
  ]);

  assert.equal(fixture.calls.sign.length, 1);
});

test("Chu upload khong con quyen chat bi tu choi", async () => {
  const fixture = createFixture({
    upload: {
      ...DEFAULT_UPLOAD,
      status: "attached",
    },
    allowed: false,
  });

  await assertAccessDenied(fixture, {
    imageId: IMAGE_ID,
    userId: OWNER_ID,
  });

  assert.equal(fixture.calls.membership.length, 1);
});

test("Nguoi ngoai cuoc tro chuyen bi tu choi", async () => {
  const fixture = createFixture({
    upload: {
      ...DEFAULT_UPLOAD,
      status: "attached",
    },
    allowed: false,
  });

  await assertAccessDenied(fixture, {
    imageId: IMAGE_ID,
    userId: OTHER_ID,
  });

  assert.equal(fixture.calls.membership.length, 1);
});

test("Admin khong duoc tu dong xem anh chat", async () => {
  const fixture = createFixture({
    upload: {
      ...DEFAULT_UPLOAD,
      status: "attached",
    },
    allowed: false,
  });

  await assertAccessDenied(fixture, {
    imageId: IMAGE_ID,
    userId: OTHER_ID,
    role: "admin",
  });
});

test("Kiem tra quyen phai tra ve true", async () => {
  const fixture = createFixture({
    upload: {
      ...DEFAULT_UPLOAD,
      status: "attached",
    },
    allowed: "true",
  });

  await assertAccessDenied(fixture, {
    imageId: IMAGE_ID,
    userId: MEMBER_ID,
  });
});

// ============================================
// 3. ẢNH KHÔNG HỢP LỆ
// ============================================

test("Anh da xoa khong duoc truy cap", async () => {
  const fixture = createFixture({
    upload: {
      ...DEFAULT_UPLOAD,
      status: "deleted",
    },
  });

  await assertAccessDenied(fixture, {
    imageId: IMAGE_ID,
    userId: OWNER_ID,
  });

  assert.equal(fixture.calls.membership.length, 0);
});

test("Anh khong ton tai tra ve 404", async () => {
  const fixture = createFixture({
    upload: null,
  });

  await assertAccessDenied(fixture, {
    imageId: IMAGE_ID,
    userId: OWNER_ID,
  });
});

test("Endpoint access chi danh cho anh chat", async () => {
  for (const purpose of ["post", "avatar"]) {
    const fixture = createFixture({
      upload: {
        ...DEFAULT_UPLOAD,
        purpose,
        status: "attached",
      },
    });

    await assertAccessDenied(fixture, {
      imageId: IMAGE_ID,
      userId: OWNER_ID,
    });

    assert.equal(fixture.calls.membership.length, 0);
  }
});

test("ID anh khong hop le tra ve 400", async () => {
  const fixture = createFixture();

  await assert.rejects(
    () => fixture.service.getImageAccess({
      imageId: "invalid-id",
      userId: OWNER_ID,
    }),
    {
      status: 400,
      code: "VALIDATION_ERROR",
    }
  );

  assert.equal(fixture.calls.find.length, 0);
  assert.equal(fixture.calls.sign.length, 0);
});

test("User ID khong hop le", async () => {
  const fixture = createFixture();

  await assert.rejects(
    () => fixture.service.getImageAccess({
      imageId: IMAGE_ID,
      userId: "invalid-user-id",
    }),
    /Invalid authenticated user ID/
  );

  assert.equal(fixture.calls.find.length, 0);
  assert.equal(fixture.calls.sign.length, 0);
});

// ============================================
// 4. LỖI TÍCH HỢP VÀ HỆ THỐNG
// ============================================

test("Chua tich hop Chat Service thi khong cap URL", async () => {
  const fixture = createFixture({
    upload: {
      ...DEFAULT_UPLOAD,
      status: "attached",
    },
    membershipConfigured: false,
  });

  await assert.rejects(
    () => fixture.service.getImageAccess({
      imageId: IMAGE_ID,
      userId: MEMBER_ID,
    }),
    /Chat image access service is not configured/
  );

  assert.equal(fixture.calls.sign.length, 0);
});

test("Kiem tra thanh vien that bai thi khong cap URL", async () => {
  const fixture = createFixture({
    upload: {
      ...DEFAULT_UPLOAD,
      status: "attached",
    },
    membershipError: new Error("Membership lookup failed"),
  });

  await assert.rejects(
    () => fixture.service.getImageAccess({
      imageId: IMAGE_ID,
      userId: MEMBER_ID,
    }),
    /Membership lookup failed/
  );

  assert.equal(fixture.calls.sign.length, 0);
});

test("Cloudinary tao URL that bai", async () => {
  const fixture = createFixture({
    cloudinaryError: new Error("Cloudinary signing failed"),
  });

  await assert.rejects(
    () => fixture.service.getImageAccess({
      imageId: IMAGE_ID,
      userId: OWNER_ID,
    }),
    /Cloudinary signing failed/
  );

  assert.equal(fixture.calls.sign.length, 1);
});

test("MongoDB chua ket noi thi khong cap URL", async () => {
  const fixture = createFixture({
    readyState: 0,
  });

  await assert.rejects(
    () => fixture.service.getImageAccess({
      imageId: IMAGE_ID,
      userId: OWNER_ID,
    }),
    /MongoDB connection is not ready/
  );

  assert.equal(fixture.calls.find.length, 0);
  assert.equal(fixture.calls.membership.length, 0);
  assert.equal(fixture.calls.sign.length, 0);
});