import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "node:http";
import app from "../src/app.js";
import { validateRegister } from "../src/validators/auth.validator.js";
import { sendVerificationEmail } from "../src/services/email.service.js";

test("register validation normalizes identity but preserves password bytes", () => {
  const result = validateRegister({ name: "  Minh Huy  ", email: "  Minh@Example.Com ", password: "ab123456 ", confirmPassword: "ab123456 " });
  assert.deepEqual(result, { name: "Minh Huy", email: "minh@example.com", password: "ab123456 " });
});

test("register validation rejects extra fields and passwords outside 8–72 bytes", () => {
  assert.throws(() => validateRegister({ name: "An", email: "a@example.com", password: "a1".repeat(40), confirmPassword: "a1".repeat(40), role: "admin" }), (error) => {
    assert.equal(error.code, "VALIDATION_ERROR");
    assert.ok(error.errors.some(({ field }) => field === "role"));
    assert.ok(error.errors.some(({ field }) => field === "password"));
    return true;
  });
});

test("register HTTP rejects invalid input before touching DB or email", async () => {
  const server = createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  try {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/auth/register`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: "A", email: "bad", password: "123", confirmPassword: "123" }),
    });
    const body = await response.json();
    assert.equal(response.status, 400);
    assert.equal(body.code, "VALIDATION_ERROR");
    assert.deepEqual(body.data, null);
    assert.ok(body.errors.some(({ field }) => field === "email"));
  } finally { await new Promise((resolve) => server.close(resolve)); }
});

test("verification email uses Gmail API and keeps the token inside encoded MIME", async () => {
  const previous = {
    GMAIL_CLIENT_ID: process.env.GMAIL_CLIENT_ID,
    GMAIL_CLIENT_SECRET: process.env.GMAIL_CLIENT_SECRET,
    GMAIL_REFRESH_TOKEN: process.env.GMAIL_REFRESH_TOKEN,
    EMAIL_FROM: process.env.EMAIL_FROM,
    EMAIL_FROM_NAME: process.env.EMAIL_FROM_NAME,
    FRONTEND_URL: process.env.FRONTEND_URL,
  };
  const originalFetch = globalThis.fetch;
  const requests = [];
  process.env.GMAIL_CLIENT_ID = "test-client-id";
  process.env.GMAIL_CLIENT_SECRET = "test-client-secret";
  process.env.GMAIL_REFRESH_TOKEN = "test-refresh-token";
  process.env.EMAIL_FROM = "sender@example.test";
  process.env.EMAIL_FROM_NAME = "Paw Home";
  process.env.FRONTEND_URL = "http://localhost:3000";
  globalThis.fetch = async (url, options) => {
    requests.push({ url, options });
    return url.includes("oauth2") ? { ok: true, json: async () => ({ access_token: "test-access-token" }) } : { ok: true };
  };
  try {
    await sendVerificationEmail({ name: "An <b>", email: "an@example.test", token: "opaque-token" });
    assert.equal(requests[0].url, "https://oauth2.googleapis.com/token");
    assert.equal(requests[0].options.body.get("grant_type"), "refresh_token");
    assert.equal(requests[1].url, "https://gmail.googleapis.com/gmail/v1/users/me/messages/send");
    assert.equal(requests[1].options.headers.Authorization, "Bearer test-access-token");
    const raw = Buffer.from(JSON.parse(requests[1].options.body).raw, "base64url").toString("utf8");
    assert.match(raw, /From: .*<sender@example.test>/);
    assert.match(raw, /To: .*<an@example.test>/);
    const html = Buffer.from(raw.split("\r\n\r\n")[1], "base64").toString("utf8");
    assert.ok(html.includes("An &lt;b&gt;"));
    assert.ok(html.includes("/verify-email?token=opaque-token"));
    assert.equal(html.includes("Xin chào An <b>"), false);
  } finally {
    globalThis.fetch = originalFetch;
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});

test("Gmail rejection logs only stage and status", async () => {
  const previous = { id: process.env.GMAIL_CLIENT_ID, secret: process.env.GMAIL_CLIENT_SECRET,
    refresh: process.env.GMAIL_REFRESH_TOKEN, from: process.env.EMAIL_FROM, front: process.env.FRONTEND_URL };
  const originalFetch = globalThis.fetch;
  const originalError = console.error;
  const logs = [];
  process.env.GMAIL_CLIENT_ID = "test-client-id";
  process.env.GMAIL_CLIENT_SECRET = "test-private-secret";
  process.env.GMAIL_REFRESH_TOKEN = "test-private-refresh";
  process.env.EMAIL_FROM = "sender@example.test";
  process.env.FRONTEND_URL = "http://localhost:3000";
  globalThis.fetch = async () => ({ ok: false, status: 401, json: async () => ({ message: "private server detail" }) });
  console.error = (...args) => logs.push(args);
  try {
    await assert.rejects(sendVerificationEmail({ name: "An", email: "an@example.test", token: "private-token" }), { code: "SERVICE_UNAVAILABLE" });
    const output = JSON.stringify(logs);
    assert.match(output, /401/);
    assert.match(output, /token/);
    for (const secret of ["test-private-secret", "test-private-refresh", "private server detail", "an@example.test", "private-token"]) assert.equal(output.includes(secret), false);
  } finally {
    globalThis.fetch = originalFetch; console.error = originalError;
    for (const [key, value] of [["GMAIL_CLIENT_ID", previous.id], ["GMAIL_CLIENT_SECRET", previous.secret], ["GMAIL_REFRESH_TOKEN", previous.refresh]]) {
      if (value === undefined) delete process.env[key]; else process.env[key] = value;
    }
    if (previous.from === undefined) delete process.env.EMAIL_FROM; else process.env.EMAIL_FROM = previous.from;
    if (previous.front === undefined) delete process.env.FRONTEND_URL; else process.env.FRONTEND_URL = previous.front;
  }
});
