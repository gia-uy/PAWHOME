import test from "node:test";
import assert from "node:assert/strict";

import Upload from "../src/models/Upload.js";

const validUpload = {
  uploadedBy: "100000000000000000000001",
  publicId: "pawhome/posts/test-image",
  url: "https://res.cloudinary.com/demo/image/upload/test.jpg",
  purpose: "post",
  format: "jpg",
  size: 102400,
  width: 800,
  height: 600,
};

function makeUpload(overrides = {}) {
  return new Upload({
    ...validUpload,
    ...overrides,
  });
}

async function expectInvalid(overrides, field) {
  await assert.rejects(
    () => makeUpload(overrides).validate(),
    (error) => Boolean(error.errors?.[field])
  );
}

test("Tao Upload hop le", async () => {
  const upload = makeUpload();

  await upload.validate();

  assert.equal(upload.status, "pending");
  assert.equal(upload.purpose, "post");
});

test("Anh avatar hop le", async () => {
  await makeUpload({
    purpose: "avatar",
  }).validate();
});

test("Anh chat co URL null", async () => {
  await makeUpload({
    purpose: "chat",
    url: null,
  }).validate();
});

test("Anh chat khong duoc co URL cong khai", async () => {
  await expectInvalid(
    { purpose: "chat" },
    "url"
  );
});

test("Anh bai dang phai co URL", async () => {
  await expectInvalid(
    { url: null },
    "url"
  );
});

test("Dinh dang anh khong hop le", async () => {
  await expectInvalid(
    { format: "gif" },
    "format"
  );
});

test("Anh dung gioi han 5 MB", async () => {
  await makeUpload({
    size: 5 * 1024 * 1024,
  }).validate();
});

test("Anh vuot qua 5 MB", async () => {
  await expectInvalid(
    { size: 5 * 1024 * 1024 + 1 },
    "size"
  );
});

test("Dung luong anh khong hop le", async () => {
  await expectInvalid(
    { size: 0 },
    "size"
  );
});

test("Kich thuoc anh khong hop le", async () => {
  await expectInvalid(
    { width: 0 },
    "width"
  );

  await expectInvalid(
    { height: -1 },
    "height"
  );
});

test("Purpose khong hop le", async () => {
  await expectInvalid(
    { purpose: "comment" },
    "purpose"
  );
});

test("Trang thai khong hop le", async () => {
  await expectInvalid(
    { status: "unknown" },
    "status"
  );
});

test("Thieu nguoi upload", async () => {
  await expectInvalid(
    { uploadedBy: undefined },
    "uploadedBy"
  );
});

test("Thieu Cloudinary publicId", async () => {
  await expectInvalid(
    { publicId: "" },
    "publicId"
  );
});