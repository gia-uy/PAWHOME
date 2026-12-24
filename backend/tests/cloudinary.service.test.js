import test from "node:test";
import assert from "node:assert/strict";
import { Writable } from "node:stream";
import { readFileSync } from "node:fs";

import {
  getCloudinary,
} from "../src/config/cloudinary.js";

import {
  createCloudinaryService,
} from "../src/services/cloudinary.service.js";

import {
  MAX_IMAGE_SIZE,
} from "../src/validators/upload.validator.js";

const jpegBuffer = readFileSync(
  new URL(
    "../../frontend/public/images/pets/cat_01.jpg",
    import.meta.url
  )
);

const fixedTime = Date.parse(
  "2026-12-19T06:00:00.000Z"
);

function setup({
  uploadError = false,
  overrideResult = {},
  destroyResult = "ok",
  privateUrl = "https://example.com/signed-image",
} = {}) {
  const calls = {
    upload: [],
    destroy: [],
    access: [],
  };

  // SDK gia lap, khong ket noi Cloudinary that.
  const client = {
    uploader: {
      upload_stream(options, callback) {
        calls.upload.push(options);

        const chunks = [];

        return new Writable({
          write(chunk, encoding, done) {
            chunks.push(Buffer.from(chunk));

            done();
          },

          final(done) {
            const buffer = Buffer.concat(chunks);

            if (uploadError) {
              callback(
                new Error("Provider error")
              );

              return done();
            }

            callback(null, {
              public_id: options.public_id,
              resource_type: "image",
              type: options.type,
              secure_url:
                "https://example.com/test.jpg",
              format: "jpg",
              bytes: buffer.length,
              width: 800,
              height: 600,

              ...overrideResult,
            });

            done();
          },
        });
      },

      async destroy(publicId, options) {
        calls.destroy.push({
          publicId,
          options,
        });

        return {
          result: destroyResult,
        };
      },
    },

    utils: {
      private_download_url(
        publicId,
        format,
        options
      ) {
        calls.access.push({
          publicId,
          format,
          options,
        });

        return privateUrl;
      },
    },
  };

  const service = createCloudinaryService({
    getClient: () => client,
    now: () => fixedTime,
  });

  return {
    service,
    calls,
  };
}

test("Thieu cau hinh Cloudinary", () => {
  assert.throws(
    () => getCloudinary({}),
    /configuration is missing/
  );
});

test("Upload anh bai dang thanh cong", async () => {
  const { service, calls } = setup();

  const result =
    await service.uploadCloudinaryImage({
      buffer: jpegBuffer,
      purpose: "post",
    });

  assert.equal(result.format, "jpg");
  assert.equal(result.size, jpegBuffer.length);
  assert.equal(result.width, 800);
  assert.ok(result.url.startsWith("https://"));

  assert.match(
    result.publicId,
    /^pawhome\/post\//
  );

  assert.equal(calls.upload[0].type, "upload");
  assert.equal(calls.upload[0].overwrite, false);
});

test("Upload anh avatar", async () => {
  const { service, calls } = setup();

  await service.uploadCloudinaryImage({
    buffer: jpegBuffer,
    purpose: "avatar",
  });

  assert.equal(calls.upload[0].type, "upload");
});

test("Anh chat dung authenticated va URL null", async () => {
  const { service, calls } = setup();

  const result =
    await service.uploadCloudinaryImage({
      buffer: jpegBuffer,
      purpose: "chat",
    });

  assert.equal(result.url, null);

  assert.equal(
    calls.upload[0].type,
    "authenticated"
  );
});

test("Du lieu upload sai khong goi SDK", async () => {
  const { service, calls } = setup();

  await assert.rejects(() =>
    service.uploadCloudinaryImage({
      buffer: Buffer.from("not-image"),
      purpose: "post",
    })
  );

  await assert.rejects(() =>
    service.uploadCloudinaryImage({
      buffer: jpegBuffer,
      purpose: "unknown",
    })
  );

  const oversized = Buffer.alloc(
    MAX_IMAGE_SIZE + 1
  );

  jpegBuffer.copy(oversized);

  await assert.rejects(() =>
    service.uploadCloudinaryImage({
      buffer: oversized,
      purpose: "post",
    })
  );

  assert.equal(calls.upload.length, 0);
});

test("Cloudinary upload loi", async () => {
  const { service } = setup({
    uploadError: true,
  });

  await assert.rejects(
    () =>
      service.uploadCloudinaryImage({
        buffer: jpegBuffer,
        purpose: "post",
      }),
    /Cloudinary upload failed/
  );
});

test("Metadata sai thi don dep anh", async () => {
  const { service, calls } = setup({
    overrideResult: {
      width: 0,
    },
  });

  await assert.rejects(() =>
    service.uploadCloudinaryImage({
      buffer: jpegBuffer,
      purpose: "post",
    })
  );

  assert.equal(calls.destroy.length, 1);

  assert.equal(
    calls.destroy[0].publicId,
    calls.upload[0].public_id
  );
});

test("Anh chat sai delivery type bi tu choi", async () => {
  const { service, calls } = setup({
    overrideResult: {
      type: "upload",
    },
  });

  await assert.rejects(() =>
    service.uploadCloudinaryImage({
      buffer: jpegBuffer,
      purpose: "chat",
    })
  );

  assert.equal(calls.destroy.length, 1);

  assert.equal(
    calls.destroy[0].options.type,
    "upload"
  );
});

test("Xoa anh theo delivery type", async () => {
  const { service, calls } = setup();

  await service.destroyCloudinaryImage({
    publicId: "pawhome/post/test",
    purpose: "post",
  });

  await service.destroyCloudinaryImage({
    publicId: "pawhome/chat/test",
    purpose: "chat",
  });

  assert.equal(
    calls.destroy[0].options.type,
    "upload"
  );

  assert.equal(
    calls.destroy[1].options.type,
    "authenticated"
  );

  assert.equal(
    calls.destroy[1].options.invalidate,
    true
  );
});

test("Xoa lai anh khong con ton tai", async () => {
  const { service } = setup({
    destroyResult: "not found",
  });

  const result =
    await service.destroyCloudinaryImage({
      publicId: "pawhome/post/test",
      purpose: "post",
    });

  assert.equal(result, true);
});

test("Cloudinary xoa anh that bai", async () => {
  const { service } = setup({
    destroyResult: "error",
  });

  await assert.rejects(() =>
    service.destroyCloudinaryImage({
      publicId: "pawhome/post/test",
      purpose: "post",
    })
  );
});

test("URL anh chat het han sau 5 phut", () => {
  const { service, calls } = setup();

  const result = service.createChatImageAccess({
    publicId: "pawhome/chat/test",
    format: "jpg",
  });

  assert.equal(
    result.expiresAt,
    "2026-12-19T06:05:00.000Z"
  );

  assert.equal(
    calls.access[0].options.expires_at,
    fixedTime / 1000 + 300
  );

  assert.equal(
    calls.access[0].options.type,
    "authenticated"
  );

  assert.equal(
    result.url,
    "https://example.com/signed-image"
  );
});

test("Tu choi format va URL truy cap sai", () => {
  const { service } = setup({
    privateUrl: "http://example.com/image",
  });

  assert.throws(() =>
    service.createChatImageAccess({
      publicId: "pawhome/chat/test",
      format: "gif",
    })
  );

  assert.throws(() =>
    service.createChatImageAccess({
      publicId: "pawhome/chat/test",
      format: "jpg",
    })
  );
});