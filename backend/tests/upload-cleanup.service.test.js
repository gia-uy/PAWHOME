import test from "node:test";
import assert from "node:assert/strict";

import {
  createUploadService,
} from "../src/services/upload.service.js";

const OWNER = "100000000000000000000001";
const OTHER_USER = "100000000000000000000002";
const IMAGE_ID = "400000000000000000000001";

class TestAppError extends Error {
  constructor(status, code, message, errors = []) {
    super(message);

    this.status = status;
    this.code = code;
    this.errors = errors;
  }
}

function setup({
  status = "pending",
  owner = OWNER,
  referencedBy = null,
  missing = false,
  race = false,
  failures = 0,
} = {}) {

  let record = missing
    ? null
    : {
        _id: IMAGE_ID,
        uploadedBy: owner,
        publicId: "pawhome/post/test",
        purpose: "post",
        status,
      };

  let active = false;

  const calls = {
    references: [],
    update: [],
    destroy: [],
    transactions: 0,
  };

  const session = {
    inTransaction: () => active,

    async withTransaction(work) {
      calls.transactions++;

      const snapshot = record
        ? { ...record }
        : null;

      active = true;

      try {
        return await work();

      } catch (error) {
        record = snapshot;

        throw error;

      } finally {
        active = false;
      }
    },
  };

  const fields = {
    posts: "imageIds",
    users: "avatarId",
    messages: "imageId",
  };

  const UploadModel = {
    db: {
      readyState: 1,

      collection(name) {
        return {
          async findOne(filter, options) {
            assert.equal(active, true);
            assert.equal(options.session, session);

            calls.references.push(name);

            assert.ok(fields[name]);

            assert.equal(
              String(filter[fields[name]]),
              IMAGE_ID
            );

            return referencedBy === name
              ? { _id: "referenced-record" }
              : null;
          },
        };
      },
    },

    findById(id) {
      const query = {
        session(value) {
          assert.equal(value, session);

          return query;
        },

        lean() {
          return query;
        },

        async exec() {
          return record && String(id) === IMAGE_ID
            ? { ...record }
            : null;
        },
      };

      return query;
    },

    updateOne(filter, update, options) {
      calls.update.push({
        filter,
        update,
        options,
      });

      return {
        async exec() {
          assert.equal(active, true);

          if (
            race ||
            !record ||
            record.status !== filter.status ||
            record.uploadedBy !== filter.uploadedBy
          ) {
            return {
              matchedCount: 0,
              modifiedCount: 0,
            };
          }

          Object.assign(record, update.$set);

          return {
            matchedCount: 1,
            modifiedCount: 1,
          };
        },
      };
    },
  };

  const cloudinaryService = {
    async destroyCloudinaryImage(options) {
      // Cloudinary chi duoc goi sau commit.
      assert.equal(active, false);
      assert.equal(record.status, "deleted");

      calls.destroy.push(options);

      if (calls.destroy.length <= failures) {
        throw new Error("Cloudinary unavailable");
      }

      return true;
    },
  };

  const service = createUploadService({
    UploadModel,
    AppError: TestAppError,
    cloudinaryService,

    runTransaction: (work) =>
      session.withTransaction(
        () => work(session)
      ),
  });

  return {
    service,
    calls,
    session,
    getRecord: () =>
      record ? { ...record } : null,
  };
}

function options(overrides = {}) {
  return {
    imageId: IMAGE_ID,
    userId: OWNER,

    ...overrides,
  };
}

test("Chu upload xoa anh pending thanh cong", async () => {
  const { service, calls, getRecord } = setup();

  const result = await service.deletePendingImage(
    options()
  );

  assert.deepEqual(result, {
    imageId: IMAGE_ID,
    status: "deleted",
  });

  assert.equal(getRecord().status, "deleted");
  assert.equal(calls.destroy.length, 1);

  assert.deepEqual(
    calls.references,
    ["posts", "users", "messages"]
  );
});

test("Anh pending con tham chieu khong duoc xoa", async () => {
  const { service, calls, getRecord } = setup({
    referencedBy: "posts",
  });

  await assert.rejects(
    () => service.deletePendingImage(options()),

    (error) => error.status === 409
  );

  assert.equal(calls.destroy.length, 0);
  assert.equal(getRecord().status, "pending");
});

test("Khong duoc xoa anh cua nguoi khac", async () => {
  const { service, calls } = setup({
    owner: OTHER_USER,
  });

  await assert.rejects(
    () => service.deletePendingImage(options()),

    (error) => error.status === 403
  );

  assert.equal(calls.destroy.length, 0);
});

test("Xoa anh khong ton tai tra ve 404", async () => {
  const { service } = setup({
    missing: true,
  });

  await assert.rejects(
    () => service.deletePendingImage(options()),

    (error) => error.status === 404
  );
});

test("Khong duoc xoa truc tiep anh attached", async () => {
  const { service, calls } = setup({
    status: "attached",
  });

  await assert.rejects(
    () => service.deletePendingImage(options()),

    (error) => error.status === 409
  );

  assert.equal(calls.destroy.length, 0);
});

test("API pending tu choi anh da deleted", async () => {
  const { service, calls } = setup({
    status: "deleted",
  });

  await assert.rejects(
    () => service.deletePendingImage(options()),

    (error) => error.status === 409
  );

  assert.equal(calls.destroy.length, 0);
});

test("Don dep anh attached khong con su dung", async () => {
  const { service, calls, getRecord } = setup({
    status: "attached",
  });

  const result =
    await service.cleanupUnusedUpload(options());

  assert.equal(result.deleted, true);
  assert.equal(getRecord().status, "deleted");
  assert.equal(calls.destroy.length, 1);
});

for (const collection of [
  "posts",
  "users",
  "messages",
]) {
  test(
    `Bao ve anh con tham chieu tu ${collection}`,

    async () => {
      const { service, calls, getRecord } =
        setup({
          status: "attached",
          referencedBy: collection,
        });

      const result =
        await service.cleanupUnusedUpload(
          options()
        );

      assert.equal(result.deleted, false);

      assert.equal(
        getRecord().status,
        "attached"
      );

      assert.equal(calls.update.length, 0);
      assert.equal(calls.destroy.length, 0);
    }
  );
}

test("Don dep anh khong ton tai", async () => {
  const { service, calls } = setup({
    missing: true,
  });

  const result =
    await service.cleanupUnusedUpload(options());

  assert.equal(result.deleted, false);
  assert.equal(calls.destroy.length, 0);
});

test("Trang thai thay doi trong luc xoa", async () => {
  const { service, calls, getRecord } = setup({
    race: true,
  });

  await assert.rejects(
    () => service.deletePendingImage(options()),

    (error) => error.status === 409
  );

  assert.equal(calls.destroy.length, 0);
  assert.equal(getRecord().status, "pending");
});

test("Thu lai khi Cloudinary loi tam thoi", async () => {
  const { service, calls } = setup({
    failures: 1,
  });

  const result =
    await service.cleanupUnusedUpload(options());

  assert.equal(result.deleted, true);
  assert.equal(calls.destroy.length, 2);
});

test("Loi cleanup lua giu metadata de thu lai", async () => {
  const { service, calls, getRecord } = setup({
    status: "attached",
    failures: 2,
  });

  await assert.rejects(
    () => service.cleanupUnusedUpload(options()),

    (error) => error.status === 500
  );

  assert.equal(calls.destroy.length, 2);
  assert.equal(getRecord().status, "deleted");

  // Thu don dep lai sau khi Cloudinary phuc hoi.
  const result =
    await service.cleanupUnusedUpload(options());

  assert.equal(result.deleted, true);
  assert.equal(calls.destroy.length, 3);
});

test("Khong destroy khi transaction chua commit", async () => {
  const { service, calls, session } = setup();

  await session.withTransaction(async () => {
    await assert.rejects(
      () =>
        service.cleanupUnusedUpload(
          options({ session })
        ),

      /cleanup must run after commit/
    );
  });

  assert.equal(calls.destroy.length, 0);
});

test("Tu choi ID anh khong hop le", async () => {
  const { service } = setup();

  await assert.rejects(
    () =>
      service.deletePendingImage(
        options({
          imageId: "invalid-id",
        })
      ),

    (error) => error.status === 400
  );
});

test("Cleanup voi session khong con transaction", async () => {
  const { service, calls, session } = setup();

  const result =
    await service.cleanupUnusedUpload(
      options({ session })
    );

  assert.equal(result.deleted, true);
  assert.equal(calls.transactions, 1);
  assert.equal(calls.destroy.length, 1);
});