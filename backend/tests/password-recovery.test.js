import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { User } from "../src/models/user.model.js";
import { PasswordResetToken } from "../src/models/password-reset-token.model.js";
import { RefreshToken } from "../src/models/refresh-token.model.js";
import { requestPasswordReset, resetPassword } from "../src/services/auth.service.js";
import { validateResetPassword } from "../src/validators/auth.validator.js";

test("reset validates token and new password with the register policy", () => {
  const token = "a".repeat(43);
  assert.deepEqual(validateResetPassword({ token, password: "sample123", confirmPassword: "sample123" }), { token, password: "sample123" });
  assert.throws(() => validateResetPassword({ token: "bad", password: "sample123", confirmPassword: "sample123" }), { code: "INVALID_TOKEN" });
  assert.throws(() => validateResetPassword({ token, password: "abcdefgh", confirmPassword: "abcdefgh" }), { code: "VALIDATION_ERROR" });
});

test("forgot response is neutral; reset link is single-use and revokes existing sessions", async () => {
  const previous = { id: process.env.GMAIL_CLIENT_ID, secret: process.env.GMAIL_CLIENT_SECRET,
    refresh: process.env.GMAIL_REFRESH_TOKEN, from: process.env.EMAIL_FROM, front: process.env.FRONTEND_URL };
  process.env.GMAIL_CLIENT_ID = "test-id"; process.env.GMAIL_CLIENT_SECRET = "test-secret";
  process.env.GMAIL_REFRESH_TOKEN = "test-refresh"; process.env.EMAIL_FROM = "sender@example.test"; process.env.FRONTEND_URL = "http://localhost:3000";
  const originals = { userFind: User.findOne, userUpdate: User.findOneAndUpdate, tokenInit: PasswordResetToken.init,
    tokenFind: PasswordResetToken.findOne, tokenUpdate: PasswordResetToken.findOneAndUpdate,
    tokenUpdateMany: PasswordResetToken.updateMany, tokenSave: PasswordResetToken.prototype.save,
    refreshUpdate: RefreshToken.updateMany, transaction: mongoose.connection.transaction, fetch: globalThis.fetch };
  const user = { _id: new mongoose.Types.ObjectId(), name: "An", email: "an@example.com" };
  let sentToken = null;
  let tokenRecord = null;
  let revoked = false;
  let newHash = null;
  User.findOne = async () => user;
  User.findOneAndUpdate = async (_filter, update) => { if (update.$set.passwordHash) newHash = update.$set.passwordHash; return user; };
  PasswordResetToken.init = async () => {};
  PasswordResetToken.findOne = (filter) => ({ sort: () => ({ session: async () => tokenRecord }), select: async () => tokenRecord && tokenRecord.tokenHash === filter.tokenHash ? tokenRecord : null });
  PasswordResetToken.prototype.save = async function () { tokenRecord = this; return this; };
  PasswordResetToken.updateMany = async () => ({ modifiedCount: 1 });
  PasswordResetToken.findOneAndUpdate = async (filter) => {
    if (!tokenRecord || tokenRecord.tokenHash !== filter.tokenHash || tokenRecord.usedAt) return null;
    tokenRecord.usedAt = new Date();
    return tokenRecord;
  };
  RefreshToken.updateMany = async (filter) => { assert.equal(filter.userId.toString(), user._id.toString()); revoked = true; return { modifiedCount: 1 }; };
  mongoose.connection.transaction = async (callback) => callback({});
  globalThis.fetch = async (url, options) => {
    if (url.includes("oauth2")) return { ok: true, json: async () => ({ access_token: "test-access" }) };
    const raw = Buffer.from(JSON.parse(options.body).raw, "base64url").toString("utf8");
    const html = Buffer.from(raw.split("\r\n\r\n")[1], "base64").toString("utf8");
    sentToken = new URL(html.match(/href="([^"]+)"/)[1].replaceAll("&amp;", "&")).searchParams.get("token");
    return { ok: true };
  };
  try {
    User.findOne = async () => null;
    assert.equal(await requestPasswordReset({ email: "missing@example.com" }), null);
    assert.equal(sentToken, null);
    User.findOne = async () => user;
    assert.equal(await requestPasswordReset({ email: "an@example.com" }), null);
    assert.equal(sentToken.length, 43);
    assert.equal(tokenRecord.tokenHash, createHash("sha256").update(sentToken).digest("hex"));
    assert.equal(await requestPasswordReset({ email: "an@example.com" }), null);
    assert.equal(await resetPassword({ token: sentToken, password: "changed123", confirmPassword: "changed123" }), null);
    assert.equal(await bcrypt.compare("changed123", newHash), true);
    assert.equal(revoked, true);
    await assert.rejects(resetPassword({ token: sentToken, password: "changed123", confirmPassword: "changed123" }), { code: "INVALID_TOKEN" });
  } finally {
    User.findOne = originals.userFind; User.findOneAndUpdate = originals.userUpdate;
    PasswordResetToken.init = originals.tokenInit; PasswordResetToken.findOne = originals.tokenFind;
    PasswordResetToken.findOneAndUpdate = originals.tokenUpdate; PasswordResetToken.updateMany = originals.tokenUpdateMany;
    PasswordResetToken.prototype.save = originals.tokenSave; RefreshToken.updateMany = originals.refreshUpdate;
    mongoose.connection.transaction = originals.transaction; globalThis.fetch = originals.fetch;
    for (const [key, value] of [["GMAIL_CLIENT_ID", previous.id], ["GMAIL_CLIENT_SECRET", previous.secret], ["GMAIL_REFRESH_TOKEN", previous.refresh]]) {
      if (value === undefined) delete process.env[key]; else process.env[key] = value;
    }
    if (previous.from === undefined) delete process.env.EMAIL_FROM; else process.env.EMAIL_FROM = previous.from;
    if (previous.front === undefined) delete process.env.FRONTEND_URL; else process.env.FRONTEND_URL = previous.front;
  }
});

test("expired unused reset link returns TOKEN_EXPIRED without changing a password", async () => {
  const originalTransaction = mongoose.connection.transaction;
  const originalUpdate = PasswordResetToken.findOneAndUpdate;
  const originalFind = PasswordResetToken.findOne;
  mongoose.connection.transaction = async (callback) => callback({});
  PasswordResetToken.findOneAndUpdate = async () => null;
  PasswordResetToken.findOne = () => ({ select: async () => ({ usedAt: null, expiresAt: new Date(Date.now() - 1000) }) });
  try {
    await assert.rejects(resetPassword({ token: "a".repeat(43), password: "changed123", confirmPassword: "changed123" }), { code: "TOKEN_EXPIRED" });
  } finally {
    mongoose.connection.transaction = originalTransaction;
    PasswordResetToken.findOneAndUpdate = originalUpdate;
    PasswordResetToken.findOne = originalFind;
  }
});
