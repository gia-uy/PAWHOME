import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import express from "express";

import {
  createUploadImageMiddleware,
} from "../src/middleware/upload.middleware.js";

import {
  validateUploadImage,
  MAX_IMAGE_SIZE,
} from "../src/validators/upload.validator.js";

// AppError gia lap, chi dung trong test.
class TestAppError extends Error {
  constructor(status, code, message, errors = []) {
    super(message);

    this.status = status;
    this.code = code;
    this.errors = errors;
  }
}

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

const app = express();

app.post(
  "/api/uploads/image",

  createUploadImageMiddleware({
    AppError: TestAppError,
  }),

  (req, res, next) => {
    const result = validateUploadImage({
      body: req.body,
      file: req.file,
    });

    if (!result.valid) {
      return next(
        new TestAppError(
          result.status,
          result.code,
          "Upload khong hop le",
          result.errors
        )
      );
    }

    const { purpose, format, size } = result.data;

    return res.status(200).json({
      success: true,
      data: {
        purpose,
        format,
        size,
      },
    });
  }
);

app.use((error, req, res, next) => {
  return res.status(error.status ?? 500).json({
    success: false,
    data: null,
    code: error.code ?? "INTERNAL_ERROR",
    message: error.message,
    errors: error.errors ?? [],
  });
});

let server;
let baseUrl;

before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, "127.0.0.1", resolve);
  });

  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) {
    await new Promise((resolve) => {
      server.close(resolve);
    });
  }
});

function addImage(
  form,
  buffer = jpegBuffer,
  mimetype = "image/jpeg",
  field = "image"
) {
  form.append(
    field,
    new Blob([buffer], { type: mimetype }),
    "test-image"
  );
}

function makeForm(
  buffer = jpegBuffer,
  mimetype = "image/jpeg"
) {
  const form = new FormData();

  form.append("purpose", "post");

  addImage(form, buffer, mimetype);

  return form;
}

async function submit(form) {
  const response = await fetch(
    `${baseUrl}/api/uploads/image`,
    {
      method: "POST",
      body: form,
    }
  );

  return {
    status: response.status,
    body: await response.json(),
  };
}

async function expectFailure(
  form,
  status = 400,
  code = "VALIDATION_ERROR"
) {
  const result = await submit(form);

  assert.equal(result.status, status);
  assert.equal(result.body.success, false);
  assert.equal(result.body.code, code);
}

test("Upload JPEG hop le", async () => {
  const result = await submit(makeForm());

  assert.equal(result.status, 200);
  assert.equal(result.body.data.format, "jpg");
});

test("Upload PNG hop le", async () => {
  const result = await submit(
    makeForm(pngBuffer, "image/png")
  );

  assert.equal(result.status, 200);
  assert.equal(result.body.data.format, "png");
});

test("Purpose gui sau file anh van hop le", async () => {
  const form = new FormData();

  addImage(form);

  form.append("purpose", "avatar");

  const result = await submit(form);

  assert.equal(result.status, 200);
  assert.equal(result.body.data.purpose, "avatar");
});

test("Khong chap nhan request JSON", async () => {
  const response = await fetch(
    `${baseUrl}/api/uploads/image`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ purpose: "post" }),
    }
  );

  assert.equal(response.status, 400);
});

test("Thieu file anh", async () => {
  const form = new FormData();

  form.append("purpose", "post");

  await expectFailure(form);
});

test("Khong duoc gui hai anh", async () => {
  const form = makeForm();

  addImage(form);

  await expectFailure(form);
});

test("Sai ten truong file", async () => {
  const form = new FormData();

  form.append("purpose", "post");

  addImage(
    form,
    jpegBuffer,
    "image/jpeg",
    "photo"
  );

  await expectFailure(form);
});

test("Thieu purpose", async () => {
  const form = new FormData();

  addImage(form);

  await expectFailure(form);
});

test("Khong duoc gui them truong", async () => {
  const form = makeForm();

  form.append("uploadedBy", "another-user");

  await expectFailure(form);
});

test("MIME type khong duoc ho tro", async () => {
  await expectFailure(
    makeForm(jpegBuffer, "application/pdf")
  );
});

test("Noi dung anh khong khop MIME type", async () => {
  await expectFailure(
    makeForm(jpegBuffer, "image/png")
  );
});

test("Chap nhan dung gioi han 5 MB", async () => {
  const buffer = Buffer.alloc(MAX_IMAGE_SIZE);

  jpegBuffer.copy(buffer);

  const result = await submit(makeForm(buffer));

  assert.equal(result.status, 200);
  assert.equal(result.body.data.size, MAX_IMAGE_SIZE);
});

test("Tu choi anh vuot qua 5 MB", async () => {
  const buffer = Buffer.alloc(MAX_IMAGE_SIZE + 1);

  jpegBuffer.copy(buffer);

  await expectFailure(
    makeForm(buffer),
    413,
    "FILE_TOO_LARGE"
  );
});

test("Multipart thieu boundary", async () => {
  const response = await fetch(
    `${baseUrl}/api/uploads/image`,
    {
      method: "POST",
      headers: {
        "Content-Type": "multipart/form-data",
      },
      body: "invalid multipart",
    }
  );

  assert.equal(response.status, 400);
});