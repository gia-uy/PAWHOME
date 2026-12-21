import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import test from "node:test";
import mongoose from "mongoose";
import app from "../src/app.js";
import { User } from "../src/models/user.model.js";
import { EmailVerificationToken } from "../src/models/email-verification-token.model.js";
import { verifyEmail } from "../src/services/auth.service.js";
import { resendVerification } from "../src/services/auth.service.js";
import { validateResendVerification, validateVerificationToken } from "../src/validators/auth.validator.js";
import { rateLimitVerificationResend } from "../src/middleware/auth-rate-limit.middleware.js";

const token = "a".repeat(43);
const tokenHash = createHash("sha256").update(token).digest("hex");

test("verification request accepts one opaque token and normalizes resend email", () => {
  assert.equal(validateVerificationToken({ token }), token);
  assert.equal(validateResendVerification({ email: "  Minh@Example.com  " }), "minh@example.com");
  assert.throws(() => validateVerificationToken({ token, role: "admin" }), { code: "INVALID_TOKEN" });
  assert.throws(() => validateResendVerification({ email: "invalid" }), { code: "VALIDATION_ERROR" });
});

test("GET cannot consume a verification token; invalid POST returns an envelope", async () => {
  const server = createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  try {
    const base = `http://127.0.0.1:${server.address().port}/api/auth/verify-email`;
    const get = await fetch(base);
    assert.equal(get.status, 404);
    const post = await fetch(base, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token: "bad" }) });
    const body = await post.json();
    assert.equal(post.status, 400);
    assert.equal(body.code, "INVALID_TOKEN");
  } finally { await new Promise((resolve) => server.close(resolve)); }
});

test("verification consumes a valid token once and updates only its user", async () => {
  const originalTransaction = mongoose.connection.transaction;
  const originalTokenUpdate = EmailVerificationToken.findOneAndUpdate;
  const originalTokenFind = EmailVerificationToken.findOne;
  const originalUserUpdate = User.findOneAndUpdate;
  const usedAt = { value: null };
  let userUpdated = false;
  mongoose.connection.transaction = async (callback) => callback({});
  EmailVerificationToken.findOneAndUpdate = async (filter, update) => {
    assert.equal(filter.tokenHash, tokenHash);
    assert.equal(filter.usedAt, null);
    if (usedAt.value) return null;
    usedAt.value = update.$set.usedAt;
    return { userId: "000000000000000000000001" };
  };
  EmailVerificationToken.findOne = () => ({ select: async () => ({ usedAt: usedAt.value, expiresAt: new Date(Date.now() + 60_000) }) });
  User.findOneAndUpdate = async (filter, update) => {
    assert.equal(filter._id, "000000000000000000000001");
    assert.equal(filter.isEmailVerified, false);
    assert.equal(update.$set.isEmailVerified, true);
    userUpdated = true;
    return { _id: filter._id };
  };
  try {
    assert.deepEqual(await verifyEmail({ token }), { isEmailVerified: true });
    assert.equal(userUpdated, true);
    await assert.rejects(verifyEmail({ token }), { code: "INVALID_TOKEN" });
  } finally {
    mongoose.connection.transaction = originalTransaction;
    EmailVerificationToken.findOneAndUpdate = originalTokenUpdate;
    EmailVerificationToken.findOne = originalTokenFind;
    User.findOneAndUpdate = originalUserUpdate;
  }
});

test("expired unused token returns TOKEN_EXPIRED", async () => {
  const originalTransaction = mongoose.connection.transaction;
  const originalTokenUpdate = EmailVerificationToken.findOneAndUpdate;
  const originalTokenFind = EmailVerificationToken.findOne;
  mongoose.connection.transaction = async (callback) => callback({});
  EmailVerificationToken.findOneAndUpdate = async () => null;
  EmailVerificationToken.findOne = () => ({ select: async () => ({ usedAt: null, expiresAt: new Date(Date.now() - 1000) }) });
  try { await assert.rejects(verifyEmail({ token }), { code: "TOKEN_EXPIRED" }); }
  finally {
    mongoose.connection.transaction = originalTransaction;
    EmailVerificationToken.findOneAndUpdate = originalTokenUpdate;
    EmailVerificationToken.findOne = originalTokenFind;
  }
});

test("resend stays neutral and honors the 60-second email cooldown", async () => {
  const originalFindUser = User.findOne;
  const originalUpdateUser = User.findOneAndUpdate;
  const originalFindToken = EmailVerificationToken.findOne;
  const originalTransaction = mongoose.connection.transaction;
  const previous = { GMAIL_CLIENT_ID: process.env.GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET: process.env.GMAIL_CLIENT_SECRET,
    GMAIL_REFRESH_TOKEN: process.env.GMAIL_REFRESH_TOKEN, EMAIL_FROM: process.env.EMAIL_FROM, FRONTEND_URL: process.env.FRONTEND_URL };
  process.env.GMAIL_CLIENT_ID = "test-id";
  process.env.GMAIL_CLIENT_SECRET = "test-secret";
  process.env.GMAIL_REFRESH_TOKEN = "test-refresh";
  process.env.EMAIL_FROM = "sender@example.test";
  process.env.FRONTEND_URL = "http://localhost:3000";
  User.findOne = async () => ({ _id: "000000000000000000000001", name: "An" });
  User.findOneAndUpdate = async () => ({ _id: "000000000000000000000001" });
  EmailVerificationToken.findOne = () => ({ sort: () => ({ session: async () => ({ createdAt: new Date() }) }) });
  mongoose.connection.transaction = async (callback) => callback({});
  try { assert.equal(await resendVerification({ email: "an@example.test" }), null); }
  finally {
    User.findOne = originalFindUser;
    User.findOneAndUpdate = originalUpdateUser;
    EmailVerificationToken.findOne = originalFindToken;
    mongoose.connection.transaction = originalTransaction;
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});

test("resend rate limit blocks the sixth request from the same IP", () => {
  const req = { ip: "test-resend-ip", socket: {} };
  for (let count = 0; count < 5; count += 1) {
    let error;
    rateLimitVerificationResend(req, {}, (value) => { error = value; });
    assert.equal(error, undefined);
  }
  let error;
  rateLimitVerificationResend(req, {}, (value) => { error = value; });
  assert.equal(error.code, "RATE_LIMIT_EXCEEDED");
});

test("email link rate limit does not combine different users behind Next Proxy", () => {
  for (const email of ["first@example.test", "second@example.test"]) {
    const req = { ip: "shared-proxy-ip", socket: {}, body: { email } };
    for (let count = 0; count < 5; count += 1) {
      let error;
      rateLimitVerificationResend(req, {}, (value) => { error = value; });
      assert.equal(error, undefined);
    }
    let error;
    rateLimitVerificationResend(req, {}, (value) => { error = value; });
    assert.equal(error.code, "RATE_LIMIT_EXCEEDED");
  }
});
