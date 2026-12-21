import assert from "node:assert/strict";
import test from "node:test";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { User } from "../src/models/user.model.js";
import { RefreshToken } from "../src/models/refresh-token.model.js";
import { loginAccount, logoutAccount, refreshAccount } from "../src/services/session.service.js";
import { validateLogin } from "../src/validators/auth.validator.js";

test("login validates input and normalizes email without trimming password", () => {
  assert.deepEqual(validateLogin({ email: "  ME@EXAMPLE.COM ", password: " x " }), { email: "me@example.com", password: " x " });
  assert.throws(() => validateLogin({ email: "bad", password: "x" }), { code: "VALIDATION_ERROR" });
  assert.throws(() => validateLogin({ email: "me@example.com", password: "x", role: "admin" }), { code: "VALIDATION_ERROR" });
});

test("login issues a session only for verified unlocked credentials; refresh rotates it and logout revokes it", async () => {
  const previousSecrets = { access: process.env.JWT_ACCESS_SECRET, refresh: process.env.JWT_REFRESH_SECRET };
  process.env.JWT_ACCESS_SECRET = "test-access-secret";
  process.env.JWT_REFRESH_SECRET = "test-refresh-secret";
  const originals = { findOne: User.findOne, findById: User.findById, init: RefreshToken.init,
    save: RefreshToken.prototype.save, update: RefreshToken.findOneAndUpdate,
    updateOne: RefreshToken.updateOne, transaction: mongoose.connection.transaction };
  const id = new mongoose.Types.ObjectId();
  const saved = [];
  const revoked = new Set();
  const user = { _id: id, name: "An", email: "an@example.com", passwordHash: await bcrypt.hash("correct123", 4),
    role: "user", isEmailVerified: true, isLocked: false, deletedAt: null };
  User.findOne = () => ({ select: async () => user });
  User.findById = () => ({ session: async () => user });
  RefreshToken.init = async () => {};
  RefreshToken.prototype.save = async function () { saved.push(this); return this; };
  RefreshToken.findOneAndUpdate = async (filter) => {
    const match = saved.find((item) => item._id.toString() === filter._id && item.userId.toString() === filter.userId && item.tokenHash === filter.tokenHash && !revoked.has(filter._id));
    if (!match) return null;
    revoked.add(filter._id);
    return match;
  };
  RefreshToken.updateOne = async (filter) => { revoked.add(filter._id); return { modifiedCount: 1 }; };
  mongoose.connection.transaction = async (callback) => callback({});
  try {
    await assert.rejects(loginAccount({ email: user.email, password: "wrong" }), { code: "INVALID_CREDENTIALS" });
    user.isEmailVerified = false;
    await assert.rejects(loginAccount({ email: user.email, password: "correct123" }), { code: "EMAIL_NOT_VERIFIED" });
    user.isEmailVerified = true; user.isLocked = true;
    await assert.rejects(loginAccount({ email: user.email, password: "correct123" }), { code: "ACCOUNT_LOCKED" });
    user.isLocked = false;
    const first = await loginAccount({ email: user.email, password: "correct123" });
    assert.equal(first.data.user.email, user.email);
    assert.equal(first.data.user.passwordHash, undefined);
    assert.equal(jwt.verify(first.data.accessToken, process.env.JWT_ACCESS_SECRET).sid, saved[0]._id.toString());
    assert.equal(saved[0].tokenHash.includes(first.refreshToken), false);
    const second = await refreshAccount(first.refreshToken);
    assert.notEqual(second.refreshToken, first.refreshToken);
    await assert.rejects(refreshAccount(first.refreshToken), { code: "INVALID_TOKEN" });
    await logoutAccount(second.refreshToken);
    await assert.rejects(refreshAccount(second.refreshToken), { code: "INVALID_TOKEN" });
  } finally {
    User.findOne = originals.findOne; User.findById = originals.findById;
    RefreshToken.init = originals.init; RefreshToken.prototype.save = originals.save;
    RefreshToken.findOneAndUpdate = originals.update; RefreshToken.updateOne = originals.updateOne;
    mongoose.connection.transaction = originals.transaction;
    if (previousSecrets.access === undefined) delete process.env.JWT_ACCESS_SECRET; else process.env.JWT_ACCESS_SECRET = previousSecrets.access;
    if (previousSecrets.refresh === undefined) delete process.env.JWT_REFRESH_SECRET; else process.env.JWT_REFRESH_SECRET = previousSecrets.refresh;
  }
});
