import test from "node:test";
import assert from "node:assert/strict";

import {
  createUploadService,
} from "../src/services/upload.service.js";

const OWNER = "100000000000000000000001";
const OTHER_USER = "100000000000000000000002";

const A = "400000000000000000000001";
const B = "400000000000000000000002";

class TestAppError extends Error {
  constructor(status, code, message, errors = []) {
    super(message);

    this.status = status;
    this.code = code;
    this.errors = errors;
  }
}

function makeRecord(id, overrides = {}) {
  return {
    _id: id,
    uploadedBy: OWNER,
    publicId: `pawhome/post/${id}`,
    url: "https://example.com/image.jpg",
    purpose: "post",
    format: "jpg",
    size: 102400,
    width: 800,
    height: 600,
    status: "pending",

    ...overrides,
  };
}

function setup(
  records = [makeRecord(A), makeRecord(B)],
  {
    race = false,
    connected = true,
  } = {}
) {
  let state = records.map((record) => ({
    ...record,
  }));

  const calls = {
    find: [],
    update: [],
    transactions: 0,
  };

  const session = {
    inTransaction: () => true,
  };

  function matches(record, filter) {
    return (
      filter._id.$in
        .map(String)
        .includes(String(record._id)) &&

      record.uploadedBy === filter.uploadedBy &&

      record.purpose === filter.purpose &&

      (
        typeof filter.status === "string"
          ? record.status === filter.status
          : filter.status.$in.includes(record.status)
      )
    );
  }

  const UploadModel = {
    db: {
      readyState: connected ? 1 : 0,
    },

    find(filter) {
      const query = {
        session(value) {
          calls.find.push({
            filter,
            session: value,
          });

          return query;
        },

        lean() {
          return query;
        },

        async exec() {
          return state
            .filter((record) =>
              matches(record, filter)
            )
            .map((record) => ({
              ...record,
            }));
        },
      };

      return query;
    },

    updateMany(filter, update, options) {
      calls.update.push({
        filter,
        update,
        options,
      });

      return {
        async exec() {
          let rows = state.filter((record) =>
            matches(record, filter)
          );

          // Gia lap mot anh thay doi trang thai
          // trong khi thuc hien attach.
          if (race) {
            rows = rows.slice(0, 1);
          }

          for (const row of rows) {
            Object.assign(row, update.$set);
          }

          return {
            matchedCount: rows.length,
            modifiedCount: rows.length,
          };
        },
      };
    },
  };

  const service = createUploadService({
    UploadModel,
    AppError: TestAppError,

    // Transaction gia lap cho unit test.
    runTransaction: async (work) => {
      calls.transactions++;

      const snapshot = state.map((record) => ({
        ...record,
      }));

      try {
        return await work(session);
      } catch (error) {
        state = snapshot;
        throw error;
      }
    },
  });

  return {
    service,
    calls,
    session,

    getRecords: () => state.map((record) => ({
      ...record,
    })),
  };
}

function options(overrides = {}) {
  return {
    imageIds: [A],
    userId: OWNER,
    purpose: "post",
    retainedIds: [],

    ...overrides,
  };
}

function isUnavailable(error) {
  return (
    error.status === 409 &&
    error.code === "UPLOAD_NOT_AVAILABLE"
  );
}

function isInvalid(error) {
  return (
    error.status === 400 &&
    error.code === "VALIDATION_ERROR"
  );
}

test("Kiem tra anh pending va giu thu tu", async () => {
  const { service } = setup();

  const result = await service.validateUploads(
    options({
      imageIds: [B, A],
    })
  );

  assert.deepEqual(
    result.map((image) => image.imageId),
    [B, A]
  );

  assert.equal(result[0].status, "pending");

  assert.equal(
    Object.hasOwn(result[0], "uploadedBy"),
    false
  );
});

test("Cho phep giu lai anh attached", async () => {
  const { service } = setup([
    makeRecord(A, {
      status: "attached",
    }),

    makeRecord(B),
  ]);

  const result = await service.validateUploads(
    options({
      imageIds: [A, B],
      retainedIds: [A],
    })
  );

  assert.equal(result[0].status, "attached");
  assert.equal(result[1].status, "pending");
});

test("Tu choi anh cua nguoi khac", async () => {
  const { service } = setup([
    makeRecord(A, {
      uploadedBy: OTHER_USER,
    }),
  ]);

  await assert.rejects(
    () => service.validateUploads(options()),
    isUnavailable
  );
});

test("Tu choi anh sai purpose", async () => {
  const { service } = setup([
    makeRecord(A, {
      purpose: "avatar",
    }),
  ]);

  await assert.rejects(
    () => service.validateUploads(options()),
    isUnavailable
  );
});

test("Tu choi anh da xoa", async () => {
  const { service } = setup([
    makeRecord(A, {
      status: "deleted",
    }),
  ]);

  await assert.rejects(
    () => service.validateUploads(options()),
    isUnavailable
  );
});

test("Tu choi anh khong ton tai", async () => {
  const { service } = setup([]);

  await assert.rejects(
    () => service.validateUploads(options()),
    isUnavailable
  );
});

test("Khong tai su dung anh attached nhu anh moi", async () => {
  const { service } = setup([
    makeRecord(A, {
      status: "attached",
    }),
  ]);

  await assert.rejects(
    () => service.validateUploads(options()),
    isUnavailable
  );
});

test("Anh pending khong phai anh cu duoc giu lai", async () => {
  const { service } = setup();

  await assert.rejects(
    () =>
      service.validateUploads(
        options({
          retainedIds: [A],
        })
      ),

    isUnavailable
  );
});

test("Tu choi ID anh bi trung", async () => {
  const { service } = setup();

  await assert.rejects(
    () =>
      service.validateUploads(
        options({
          imageIds: [A, A],
        })
      ),

    isInvalid
  );
});

test("Tu choi so luong anh khong hop le", async () => {
  const { service } = setup();

  await assert.rejects(
    () =>
      service.validateUploads(
        options({
          imageIds: [],
        })
      ),

    isInvalid
  );

  await assert.rejects(
    () =>
      service.validateUploads(
        options({
          imageIds: [A, B, A, B, A, B],
        })
      ),

    isInvalid
  );

  await assert.rejects(
    () =>
      service.validateUploads(
        options({
          imageIds: [A, B],
          purpose: "avatar",
        })
      ),

    isInvalid
  );
});

test("Retained ID phai nam trong imageIds", async () => {
  const { service } = setup();

  await assert.rejects(
    () =>
      service.validateUploads(
        options({
          retainedIds: [B],
        })
      ),

    isInvalid
  );
});

test("Anh chat khong duoc tai su dung", async () => {
  const { service } = setup([
    makeRecord(A, {
      purpose: "chat",
      url: null,
      status: "attached",
    }),
  ]);

  await assert.rejects(
    () =>
      service.validateUploads(
        options({
          purpose: "chat",
          retainedIds: [A],
        })
      ),

    isUnavailable
  );
});

test("Attach su dung session cua Post Service", async () => {
  const { service, calls, session } = setup();

  const result = await service.attachUploads(
    options({
      session,
    })
  );

  assert.equal(result[0].status, "attached");

  assert.equal(calls.transactions, 0);

  assert.equal(
    calls.update[0].options.session,
    session
  );
});

test("Attach tao transaction khi khong co session", async () => {
  const { service, calls, getRecords } = setup();

  await service.attachUploads(
    options({
      imageIds: [A, B],
    })
  );

  assert.equal(calls.transactions, 1);

  assert.ok(
    getRecords().every(
      (image) => image.status === "attached"
    )
  );
});

test("Attach khong day du thi rollback", async () => {
  const { service, getRecords } = setup(
    [makeRecord(A), makeRecord(B)],
    { race: true }
  );

  await assert.rejects(
    () =>
      service.attachUploads(
        options({
          imageIds: [A, B],
        })
      ),

    isUnavailable
  );

  assert.ok(
    getRecords().every(
      (image) => image.status === "pending"
    )
  );
});

test("MongoDB chua ket noi", async () => {
  const { service } = setup(
    [],
    { connected: false }
  );

  await assert.rejects(
    () => service.validateUploads(options()),
    /MongoDB connection is not ready/
  );
});

test("Anh avatar va chat pending hop le", async () => {
  const { service } = setup([
    makeRecord(A, {
      purpose: "avatar",
    }),

    makeRecord(B, {
      purpose: "chat",
      url: null,
    }),
  ]);

  const avatar = await service.validateUploads(
    options({
      purpose: "avatar",
    })
  );

  const chat = await service.validateUploads(
    options({
      purpose: "chat",
      imageIds: [B],
    })
  );

  assert.equal(avatar[0].purpose, "avatar");
  assert.equal(chat[0].url, null);
});

test("Tu choi ID anh khong hop le", async () => {
  const { service } = setup();

  await assert.rejects(
    () =>
      service.validateUploads(
        options({
          imageIds: ["invalid-id"],
        })
      ),

    isInvalid
  );
});