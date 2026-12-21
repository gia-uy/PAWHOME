import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  validateUploadImage,
  detectImageFormat,
  MAX_IMAGE_SIZE,
} from "../src/validators/upload.validator.js";

// Tái sử dụng ảnh có sẵn trong dự án.
const jpegBuffer = readFileSync(
  new URL(
    "../../frontend/public/images/pets/cat_01.jpg",
    import.meta.url
  )
);

const pngBuffer = readFileSync(
  new URL(
    "../../frontend/public/images/home/card_lost.png",
    import.meta.url
  )
);

function makeFile(
  buffer = jpegBuffer,
  mimetype = "image/jpeg"
) {
  return {
    buffer,
    mimetype,
    size: buffer.length,
  };
}

function validate(
  body = { purpose: "post" },
  file = makeFile()
) {
  return validateUploadImage({ body, file });
}

test("Anh JPEG hop le", () => {
  const result = validate();

  assert.equal(result.valid, true);
  assert.equal(result.data.format, "jpg");
  assert.equal(result.data.size, jpegBuffer.length);
});

test("Anh PNG hop le", () => {
  const result = validate(
    { purpose: "post" },
    makeFile(pngBuffer, "image/png")
  );

  assert.equal(result.valid, true);
  assert.equal(result.data.format, "png");
});

test("Nhan dien chu ky WebP", () => {
  // Header gia lap de kiem tra nhan dien dinh dang.
  const buffer = Buffer.from(
    "524946460c0000005745425056503820",
    "hex"
  );

  assert.equal(detectImageFormat(buffer), "webp");
});

test("Purpose avatar va chat hop le", () => {
  for (const purpose of ["avatar", "chat"]) {
    const result = validate({ purpose });

    assert.equal(result.valid, true);
    assert.equal(result.data.purpose, purpose);
  }
});

test("Purpose khong hop le", () => {
  const result = validate({ purpose: "comment" });

  assert.equal(result.valid, false);
  assert.equal(result.status, 400);
});

test("Tu choi truong khong duoc phep", () => {
  const result = validate({
    purpose: "post",
    uploadedBy: "another-user",
  });

  assert.equal(result.valid, false);

  assert.ok(
    result.errors.some(
      (error) => error.field === "uploadedBy"
    )
  );
});

test("Body khong hop le", () => {
  const result = validate(null);

  assert.equal(result.valid, false);
});

test("Thieu file anh", () => {
  const result = validateUploadImage({
    body: { purpose: "post" },
  });

  assert.equal(result.valid, false);
});

test("File rong", () => {
  const result = validate(
    { purpose: "post" },
    makeFile(Buffer.alloc(0))
  );

  assert.equal(result.valid, false);
});

test("MIME type khong duoc ho tro", () => {
  const result = validate(
    { purpose: "post" },
    makeFile(jpegBuffer, "application/pdf")
  );

  assert.equal(result.valid, false);
});

test("File PDF gia mao JPEG", () => {
  const result = validate(
    { purpose: "post" },
    makeFile(
      Buffer.from("%PDF-1.7"),
      "image/jpeg"
    )
  );

  assert.equal(result.valid, false);
  assert.equal(result.status, 400);
});

test("Noi dung JPEG khong khop MIME PNG", () => {
  const result = validate(
    { purpose: "post" },
    makeFile(jpegBuffer, "image/png")
  );

  assert.equal(result.valid, false);
});

test("Anh vuot qua 5 MB", () => {
  const buffer = Buffer.alloc(MAX_IMAGE_SIZE + 1);

  const result = validate(
    { purpose: "post" },
    makeFile(buffer)
  );

  assert.equal(result.valid, false);
  assert.equal(result.status, 413);
  assert.equal(result.code, "FILE_TOO_LARGE");
});

test("Bo loc dung luong chap nhan dung 5 MB", () => {
  // Buffer gia lap de kiem tra gia tri bien dung luong.
  const buffer = Buffer.alloc(MAX_IMAGE_SIZE);

  jpegBuffer.copy(buffer);

  const result = validate(
    { purpose: "post" },
    makeFile(buffer)
  );

  assert.equal(result.valid, true);
  assert.equal(result.data.size, MAX_IMAGE_SIZE);
});

test("Chu ky anh khong day du", () => {
  const buffer = Buffer.from([0xff, 0xd8]);

  assert.equal(detectImageFormat(buffer), null);
});