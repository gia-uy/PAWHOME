import test from "node:test";
import assert from "node:assert/strict";

import {
  createPostMutationService,
} from "../src/services/post.service.js";

const OWNER = "100000000000000000000001";
const POST_ID = "300000000000000000000001";
const IMAGE_ID = "400000000000000000000001";

class FixtureAppError extends Error {
  constructor(status, code, message, errors = []) {
    super(message);
    this.status = status;
    this.code = code;
    this.errors = errors;
  }
}

// Dữ liệu tạo bài hợp lệ
function validPayload() {
  return {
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
    eventDate: "2025-07-01",
    healthCondition: null,
    adoptionCondition: null,
    imageIds: [IMAGE_ID],
  };
}

// Giả lập database, transaction và Upload Service
function makeFixture({ failure = null } = {}) {
  const calls = [];
  const records = [];
  const session = {};
  let attached = false;

  class FixturePost {
    static db = {
      readyState: 1,
    };

    constructor(data) {
      Object.assign(this, data);

      this._id = POST_ID;
      this.createdAt = new Date();
      this.updatedAt = new Date();
    }

    async save(options) {
      assert.equal(options.session, session);

      calls.push("save");

      if (failure === "save") {
        throw new Error("Save failed");
      }

      records.push(this);
    }

    static aggregate(pipeline) {
      return {
        session(value) {
          assert.equal(value, session);

          return {
            async exec() {
              calls.push("dto");

              const match = pipeline[0].$match;

              const record = records.find((item) =>
                String(item._id) === String(match._id) &&
                String(item.authorId) === String(match.authorId) &&
                item.deletedAt === null
              );

              if (!record || !attached) {
                return [];
              }

              return [
                {
                  ...record,
                  _author: [
                    {
                      _id: OWNER,
                      name: "Fixture User",
                    },
                  ],
                  _avatar: [],
                  _images: [
                    {
                      _id: IMAGE_ID,
                      url: "https://example.com/pet.jpg",
                    },
                  ],
                  _comments: [],
                },
              ];
            },
          };
        },
      };
    }
  }

  const uploadService = {
    async validateUploads(options) {
      calls.push("validateUploads");

      assert.deepEqual(options.imageIds, [IMAGE_ID]);
      assert.equal(options.userId, OWNER);
      assert.equal(options.purpose, "post");
      assert.deepEqual(options.retainedIds, []);
      assert.equal(options.session, session);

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
      assert.equal(options.userId, OWNER);

      attached = true;

      if (failure === "attach") {
        throw new Error("Attach failed");
      }
    },
  };

  const service = createPostMutationService({
    PostModel: FixturePost,
    AppError: FixtureAppError,
    uploadService,

    async runTransaction(work) {
      calls.push("begin");

      try {
        const result = await work(session);

        calls.push("commit");

        return result;
      } catch (error) {
        records.length = 0;
        attached = false;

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
    calls,
    records,
    isAttached: () => attached,
  };
}

// 1. Tạo bài hợp lệ
test("Tao bai dang thanh cong", async () => {
  const { service, records, calls } = makeFixture();

  const result = await service.createPost(
    OWNER,
    validPayload()
  );

  assert.equal(result._id, POST_ID);
  assert.equal(result.authorId, OWNER);
  assert.equal(result.status, "active");
  assert.equal(result.isHidden, false);
  assert.equal(result.deletedAt, null);
  assert.equal(result.images.length, 1);
  assert.equal(result.images[0].imageId, IMAGE_ID);
  assert.equal(records.length, 1);

  assert.deepEqual(calls, [
    "begin",
    "validateUploads",
    "save",
    "attachUploads",
    "dto",
    "commit",
    "revalidate",
  ]);
});

// 2. Tiêu đề không hợp lệ
test("Tieu de khong hop le", async () => {
  const { service, calls } = makeFixture();

  await assert.rejects(
    () => service.createPost(OWNER, {
      ...validPayload(),
      title: "",
    }),
    {
      status: 400,
      code: "VALIDATION_ERROR",
    }
  );

  assert.deepEqual(calls, []);
});

// 3. Không được tự truyền authorId
test("Khong duoc tu truyen authorId", async () => {
  const { service, calls } = makeFixture();

  await assert.rejects(
    () => service.createPost(OWNER, {
      ...validPayload(),
      authorId: OWNER,
    }),
    {
      status: 400,
      code: "VALIDATION_ERROR",
    }
  );

  assert.deepEqual(calls, []);
});

// 4. Không được tự đặt trạng thái hoặc ẩn bài
test("Khong duoc tu dat trang thai bai dang", async () => {
  const { service, calls } = makeFixture();

  await assert.rejects(
    () => service.createPost(OWNER, {
      ...validPayload(),
      status: "completed",
      isHidden: true,
    }),
    {
      status: 400,
      code: "VALIDATION_ERROR",
    }
  );

  assert.deepEqual(calls, []);
});

// 5. Không có ảnh
test("Bai dang khong co anh", async () => {
  const { service, calls } = makeFixture();

  await assert.rejects(
    () => service.createPost(OWNER, {
      ...validPayload(),
      imageIds: [],
    }),
    {
      status: 400,
      code: "VALIDATION_ERROR",
    }
  );

  assert.deepEqual(calls, []);
});

// 6. Ảnh không hợp lệ
test("Upload khong hop le tra ve 409", async () => {
  const { service, calls, records } = makeFixture({
    failure: "validate",
  });

  await assert.rejects(
    () => service.createPost(OWNER, validPayload()),
    {
      status: 409,
      code: "UPLOAD_NOT_AVAILABLE",
    }
  );

  assert.equal(records.length, 0);

  assert.deepEqual(calls, [
    "begin",
    "validateUploads",
    "rollback",
  ]);
});

// 7. Lưu bài đăng thất bại
test("Luu bai that bai thi rollback", async () => {
  const { service, calls, records } = makeFixture({
    failure: "save",
  });

  await assert.rejects(
    () => service.createPost(OWNER, validPayload()),
    /Save failed/
  );

  assert.equal(records.length, 0);
  assert.equal(calls.includes("attachUploads"), false);
  assert.equal(calls.includes("revalidate"), false);
  assert.equal(calls.at(-1), "rollback");
});

// 8. Xác nhận ảnh thất bại
test("Attach anh that bai thi rollback", async () => {
  const {
    service,
    calls,
    records,
    isAttached,
  } = makeFixture({
    failure: "attach",
  });

  await assert.rejects(
    () => service.createPost(OWNER, validPayload()),
    /Attach failed/
  );

  assert.equal(records.length, 0);
  assert.equal(isAttached(), false);
  assert.equal(calls.includes("commit"), false);
  assert.equal(calls.includes("revalidate"), false);
  assert.equal(calls.at(-1), "rollback");
});