import test from "node:test";
import assert from "node:assert/strict";

import {
  createPostMutationService,
} from "../src/services/post.service.js";

const OWNER = "100000000000000000000001";
const OTHER = "100000000000000000000002";

const POST_ID = "300000000000000000000001";

const IMAGE_1 = "400000000000000000000001";
const IMAGE_2 = "400000000000000000000002";
const IMAGE_3 = "400000000000000000000003";

class FixtureAppError extends Error {
  constructor(status, code, message, errors = []) {
    super(message);

    this.status = status;
    this.code = code;
    this.errors = errors;
  }
}

function makeFixture({
  hidden = false,
  deleted = false,
  failure = null,
} = {}) {
  const calls = [];
  const session = {};

  const uploadCalls = [];
  const cleanupCalls = [];

  const record = {
    _id: POST_ID,
    authorId: OWNER,

    type: "lost",
    title: "Tìm bé mèo Mướp thất lạc",

    petName: "Mướp",
    species: "cat",
    customSpecies: null,
    breed: "Mèo ta",

    gender: "male",
    ageMonths: 24,
    colors: ["yellow", "white"],

    characteristics: "Đeo vòng cổ màu đỏ",
    description: "Bé mèo đi lạc gần khu vực nhà.",

    city: "01",
    area: "00004",

    eventDate: new Date("2025-07-01"),

    healthCondition: null,
    adoptionCondition: null,

    imageIds: [IMAGE_1, IMAGE_2],

    status: "active",
    isHidden: hidden,
    deletedAt: deleted ? new Date() : null,

    createdAt: new Date(),
    updatedAt: new Date(),

    set(data) {
      Object.assign(this, data);
    },

    async save(options) {
      assert.equal(options.session, session);

      calls.push("save");
    },
  };

  let attachedIds = [IMAGE_1, IMAGE_2];

  const PostModel = {
    db: {
      readyState: 1,
    },

    findOne(filter) {
      return {
        session(value) {
          assert.equal(value, session);

          return {
            async exec() {
              calls.push("findOne");

              if (
                String(filter._id) !== record._id ||
                record.deletedAt !== null
              ) {
                return null;
              }

              return record;
            },
          };
        },
      };
    },

    aggregate(pipeline) {
      return {
        session(value) {
          assert.equal(value, session);

          return {
            async exec() {
              calls.push("dto");

              const filter = pipeline[0].$match;

              if (
                String(filter._id) !== record._id ||
                String(filter.authorId) !== record.authorId ||
                record.deletedAt !== null
              ) {
                return [];
              }

              return [{
                ...record,

                _author: [{
                  _id: OWNER,
                  name: "Fixture User",
                }],

                _avatar: [],

                _images: attachedIds.map((imageId) => ({
                  _id: imageId,
                  url: `https://example.com/${imageId}.jpg`,
                })),

                _comments: [],
              }];
            },
          };
        },
      };
    },
  };

  const uploadService = {
    async validateUploads(options) {
      calls.push("validateUploads");
      uploadCalls.push(options);

      assert.equal(options.session, session);
      assert.equal(options.userId, OWNER);
      assert.equal(options.purpose, "post");

      if (failure === "validate") {
        throw new FixtureAppError(
          409,
          "UPLOAD_NOT_AVAILABLE",
          "Ảnh không hợp lệ."
        );
      }
    },

    async attachUploads(options) {
      calls.push("attachUploads");

      assert.equal(options.session, session);

      attachedIds = [...new Set([
        ...attachedIds,
        ...options.imageIds,
      ])];

      if (failure === "attach") {
        throw new Error("Attach failed");
      }
    },

    async cleanupUnusedUpload(options) {
      calls.push("cleanup");
      cleanupCalls.push(options);

      if (failure === "cleanup") {
        throw new Error("Cleanup failed");
      }

      attachedIds = attachedIds.filter(
        (id) => id !== options.imageId
      );

      return {
        imageId: options.imageId,
        deleted: true,
      };
    },
  };

  const service = createPostMutationService({
    PostModel,
    AppError: FixtureAppError,
    uploadService,

    async runTransaction(work) {
      const snapshot = {
        ...record,
        imageIds: [...record.imageIds],
      };

      const oldAttachedIds = [...attachedIds];

      calls.push("begin");

      try {
        const result = await work(session);

        calls.push("commit");

        return result;
      } catch (error) {
        Object.assign(record, snapshot);
        attachedIds = oldAttachedIds;

        calls.push("rollback");

        throw error;
      }
    },

    async revalidate() {
      calls.push("revalidate");

      return true;
    },
  });

  return {
    service,
    record,
    calls,
    uploadCalls,
    cleanupCalls,
  };
}

// 1. Chỉnh sửa thông tin thành công
test("Chu bai chinh sua thanh cong", async () => {
  const { service, record, calls } = makeFixture();

  const title = "Thông tin tìm bé Mướp mới";

  const result = await service.updatePost(
    OWNER,
    POST_ID,
    { title }
  );

  assert.equal(result.title, title);
  assert.equal(record.title, title);
  assert.equal(result.type, "lost");
  assert.equal(result.authorId, OWNER);

  assert.deepEqual(calls, [
    "begin",
    "findOne",
    "save",
    "dto",
    "commit",
    "revalidate",
  ]);
});

// 2. Chỉnh sửa bài bị ẩn
test("Chinh sua bai bi an van giu trang thai an", async () => {
  const { service, record } = makeFixture({
    hidden: true,
  });

  const result = await service.updatePost(
    OWNER,
    POST_ID,
    { title: "Thông tin đã được cập nhật" }
  );

  assert.equal(result.isHidden, true);
  assert.equal(record.isHidden, true);
});

// 3. Giữ ảnh cũ và thêm ảnh mới
test("Cap nhat anh giu lai anh cu hop le", async () => {
  const {
    service,
    calls,
    uploadCalls,
    cleanupCalls,
  } = makeFixture();

  const result = await service.updatePost(
    OWNER,
    POST_ID,
    {
      imageIds: [IMAGE_2, IMAGE_3],
    }
  );

  assert.deepEqual(
    result.images.map((image) => image.imageId),
    [IMAGE_2, IMAGE_3]
  );

  assert.deepEqual(
    uploadCalls[0].retainedIds,
    [IMAGE_2]
  );

  assert.deepEqual(cleanupCalls, [{
    imageId: IMAGE_1,
    userId: OWNER,
  }]);

  assert.deepEqual(calls, [
    "begin",
    "findOne",
    "validateUploads",
    "save",
    "attachUploads",
    "dto",
    "commit",
    "revalidate",
    "cleanup",
  ]);
});

// 4. Không được sửa bài người khác
test("Khong duoc sua bai nguoi khac", async () => {
  const { service, calls } = makeFixture();

  await assert.rejects(
    () => service.updatePost(
      OTHER,
      POST_ID,
      { title: "Tiêu đề mới" }
    ),
    {
      status: 403,
      code: "FORBIDDEN",
    }
  );

  assert.equal(calls.includes("save"), false);
  assert.equal(calls.includes("revalidate"), false);
});

// 5. Không được sửa bài đã xóa
test("Bai da xoa tra ve 404", async () => {
  const { service } = makeFixture({
    deleted: true,
  });

  await assert.rejects(
    () => service.updatePost(
      OWNER,
      POST_ID,
      { title: "Tiêu đề mới" }
    ),
    {
      status: 404,
      code: "NOT_FOUND",
    }
  );
});

// 6. Bài không tồn tại
test("Bai khong ton tai tra ve 404", async () => {
  const { service } = makeFixture();

  await assert.rejects(
    () => service.updatePost(
      OWNER,
      "300000000000000000000099",
      { title: "Tiêu đề mới" }
    ),
    {
      status: 404,
      code: "NOT_FOUND",
    }
  );
});

// 7. Không cho chỉnh các trường bị cấm
test("Khong duoc sua truong do server quan ly", async () => {
  const { service, record, calls } = makeFixture();

  for (const body of [
    { type: "adoption" },
    { authorId: OTHER },
    { status: "completed" },
    { isHidden: true },
    { deletedAt: new Date().toISOString() },
  ]) {
    await assert.rejects(
      () => service.updatePost(OWNER, POST_ID, body),
      {
        status: 400,
        code: "VALIDATION_ERROR",
      }
    );
  }

  assert.equal(record.type, "lost");
  assert.equal(record.authorId, OWNER);
  assert.equal(record.status, "active");
  assert.equal(record.isHidden, false);

  assert.equal(calls.includes("save"), false);
  assert.equal(calls.includes("revalidate"), false);
});

// 8. Không cho xóa toàn bộ ảnh
test("Khong duoc xoa toan bo anh", async () => {
  const { service, calls } = makeFixture();

  await assert.rejects(
    () => service.updatePost(
      OWNER,
      POST_ID,
      { imageIds: [] }
    ),
    {
      status: 400,
      code: "VALIDATION_ERROR",
    }
  );

  assert.equal(calls.includes("save"), false);
});

// 9. Ảnh mới không hợp lệ
test("Anh moi khong hop le thi khong luu", async () => {
  const { service, record, calls } = makeFixture({
    failure: "validate",
  });

  await assert.rejects(
    () => service.updatePost(
      OWNER,
      POST_ID,
      { imageIds: [IMAGE_3] }
    ),
    {
      status: 409,
      code: "UPLOAD_NOT_AVAILABLE",
    }
  );

  assert.deepEqual(
    record.imageIds,
    [IMAGE_1, IMAGE_2]
  );

  assert.equal(calls.includes("save"), false);
  assert.equal(calls.includes("revalidate"), false);
  assert.equal(calls.at(-1), "rollback");
});

// 10. Attach thất bại phải rollback
test("Attach anh that bai thi rollback", async () => {
  const { service, record, calls } = makeFixture({
    failure: "attach",
  });

  await assert.rejects(
    () => service.updatePost(
      OWNER,
      POST_ID,
      { imageIds: [IMAGE_3] }
    ),
    /Attach failed/
  );

  assert.deepEqual(
    record.imageIds,
    [IMAGE_1, IMAGE_2]
  );

  assert.equal(calls.includes("commit"), false);
  assert.equal(calls.includes("cleanup"), false);
  assert.equal(calls.includes("revalidate"), false);
});

// 11. Dọn ảnh thất bại không hủy bài đã lưu
test("Cleanup that bai van giu ket qua cap nhat", async () => {
  const { service, record, calls } = makeFixture({
    failure: "cleanup",
  });

  const result = await service.updatePost(
    OWNER,
    POST_ID,
    { imageIds: [IMAGE_2] }
  );

  assert.equal(result.images.length, 1);
  assert.deepEqual(record.imageIds, [IMAGE_2]);

  assert.equal(calls.includes("commit"), true);
  assert.equal(calls.includes("revalidate"), true);
  assert.equal(calls.includes("cleanup"), true);
});