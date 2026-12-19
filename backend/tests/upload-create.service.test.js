import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  createUploadService,
} from "../src/services/upload.service.js";

import {
  MAX_IMAGE_SIZE,
} from "../src/validators/upload.validator.js";

const OWNER = "100000000000000000000001";
const IMAGE_ID = "400000000000000000000001";

const buffer = readFileSync(
  new URL(
    "../../frontend/public/images/pets/cat_01.jpg",
    import.meta.url
  )
);

class TestAppError extends Error {
  constructor(status, code, message, errors = []) {
    super(message);

    this.status = status;
    this.code = code;
    this.errors = errors;
  }
}

function setup({
  connected = true,
  uploadError = false,
  saveError = false,
  cleanupError = false,
} = {}) {

  const calls = {
    upload: [],
    save: [],
    destroy: [],
  };

  class FakeUpload {
    static db = {
      readyState: connected ? 1 : 0,
    };

    constructor(data) {
      Object.assign(this, data);

      this._id = IMAGE_ID;
    }

    async save() {
      calls.save.push({
        ...this,
      });

      if (saveError) {
        throw new Error("MongoDB save failed");
      }

      return this;
    }
  }

  const cloudinaryService = {
    async uploadCloudinaryImage(options) {
      calls.upload.push(options);

      if (uploadError) {
        throw new Error("Cloudinary upload failed");
      }

      return {
        publicId: `pawhome/${options.purpose}/test`,
        url: "https://example.com/test.jpg",
        format: "jpg",
        size: options.buffer.length,
        width: 800,
        height: 600,
      };
    },

    async destroyCloudinaryImage(options) {
      calls.destroy.push(options);

      if (cleanupError) {
        throw new Error("Cleanup failed");
      }

      return true;
    },
  };

  const service = createUploadService({
    UploadModel: FakeUpload,
    AppError: TestAppError,
    cloudinaryService,
  });

  return {
    service,
    calls,
  };
}

function options(overrides = {}) {
  return {
    userId: OWNER,
    purpose: "post",
    buffer,

    ...overrides,
  };
}

test("Tao ban ghi upload pending", async () => {
  const { service, calls } = setup();

  const result = await service.createPendingUpload(
    options()
  );

  assert.equal(result.imageId, IMAGE_ID);
  assert.equal(result.status, "pending");
  assert.equal(result.purpose, "post");

  assert.equal(
    calls.save[0].uploadedBy,
    OWNER
  );

  assert.equal(calls.upload.length, 1);
  assert.equal(calls.save.length, 1);
  assert.equal(calls.destroy.length, 0);

  assert.equal(
    Object.hasOwn(result, "uploadedBy"),
    false
  );
});

test("Tao ban ghi anh avatar", async () => {
  const { service, calls } = setup();

  const result = await service.createPendingUpload(
    options({
      purpose: "avatar",
    })
  );

  assert.equal(result.purpose, "avatar");
  assert.equal(result.status, "pending");

  assert.equal(
    calls.upload[0].purpose,
    "avatar"
  );
});

test("Anh chat luu URL null", async () => {
  const { service, calls } = setup();

  const result = await service.createPendingUpload(
    options({
      purpose: "chat",
    })
  );

  assert.equal(result.url, null);
  assert.equal(calls.save[0].url, null);
});

test("User ID khong hop le", async () => {
  const { service, calls } = setup();

  await assert.rejects(
    () =>
      service.createPendingUpload(
        options({
          userId: "invalid-user",
        })
      )
  );

  assert.equal(calls.upload.length, 0);
  assert.equal(calls.save.length, 0);
});

test("Purpose khong hop le", async () => {
  const { service, calls } = setup();

  await assert.rejects(
    () =>
      service.createPendingUpload(
        options({
          purpose: "comment",
        })
      ),

    (error) =>
      error.status === 400 &&
      error.code === "VALIDATION_ERROR"
  );

  assert.equal(calls.upload.length, 0);
});

test("File rong hoac sai dinh dang", async () => {
  const { service, calls } = setup();

  for (const invalidBuffer of [
    Buffer.alloc(0),
    Buffer.from("%PDF-1.7"),
    "not-a-buffer",
  ]) {
    await assert.rejects(
      () =>
        service.createPendingUpload(
          options({
            buffer: invalidBuffer,
          })
        ),

      (error) => error.status === 400
    );
  }

  assert.equal(calls.upload.length, 0);
});

test("File vuot qua 5 MB", async () => {
  const { service, calls } = setup();

  const oversized = Buffer.alloc(
    MAX_IMAGE_SIZE + 1
  );

  buffer.copy(oversized);

  await assert.rejects(
    () =>
      service.createPendingUpload(
        options({
          buffer: oversized,
        })
      ),

    (error) =>
      error.status === 413 &&
      error.code === "FILE_TOO_LARGE"
  );

  assert.equal(calls.upload.length, 0);
});

test("MongoDB chua ket noi thi khong upload", async () => {
  const { service, calls } = setup({
    connected: false,
  });

  await assert.rejects(
    () =>
      service.createPendingUpload(options()),

    /MongoDB connection is not ready/
  );

  assert.equal(calls.upload.length, 0);
});

test("Cloudinary loi thi khong luu MongoDB", async () => {
  const { service, calls } = setup({
    uploadError: true,
  });

  await assert.rejects(
    () =>
      service.createPendingUpload(options()),

    /Cloudinary upload failed/
  );

  assert.equal(calls.save.length, 0);
  assert.equal(calls.destroy.length, 0);
});

test("Luu MongoDB that bai thi don dep anh", async () => {
  const { service, calls } = setup({
    saveError: true,
  });

  await assert.rejects(
    () =>
      service.createPendingUpload(options()),

    /MongoDB save failed/
  );

  assert.equal(calls.destroy.length, 1);

  assert.equal(
    calls.destroy[0].publicId,
    "pawhome/post/test"
  );

  assert.equal(
    calls.destroy[0].purpose,
    "post"
  );
});

test("Cleanup loi van giu loi luu ban ghi ban dau", async () => {
  const { service, calls } = setup({
    saveError: true,
    cleanupError: true,
  });

  await assert.rejects(
    () =>
      service.createPendingUpload(options()),

    /MongoDB save failed/
  );

  assert.equal(calls.destroy.length, 1);
});