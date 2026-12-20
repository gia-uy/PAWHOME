import assert from "node:assert/strict";
import { createServer } from "node:http";
import test from "node:test";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import app from "../src/app.js";
import { User } from "../src/models/user.model.js";
import { RefreshToken } from "../src/models/refresh-token.model.js";
import { requireAdmin } from "../src/middleware/auth.middleware.js";

test("GET me requires an active matching session and rejects expired, revoked, locked or deleted accounts", async () => {
  const oldSecret = process.env.JWT_ACCESS_SECRET;
  const oldSessionFind = RefreshToken.findOne;
  const oldUserFind = User.findById;
  process.env.JWT_ACCESS_SECRET = "middleware-test-secret";
  const userId = new mongoose.Types.ObjectId().toString();
  const sid = new mongoose.Types.ObjectId().toString();
  let hasSession = true;
  const user = { _id: new mongoose.Types.ObjectId(userId), name: "An", email: "an@example.com", role: "user",
    isEmailVerified: true, isLocked: false, deletedAt: null, avatarId: null, phone: null, bio: null };
  RefreshToken.findOne = async (filter) => {
    assert.equal(filter._id, sid);
    assert.equal(filter.userId, userId);
    return hasSession ? { _id: sid } : null;
  };
  User.findById = async () => user;
  const server = createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const endpoint = `http://127.0.0.1:${server.address().port}/api/users/me`;
  const token = (claims = {}, options = {}) => jwt.sign({ sub: userId, role: "user", sid, ...claims }, process.env.JWT_ACCESS_SECRET, options);
  const call = async (accessToken) => {
    const response = await fetch(endpoint, { headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {} });
    return { status: response.status, body: await response.json() };
  };
  try {
    assert.equal((await call()).body.code, "UNAUTHORIZED");
    const valid = await call(token());
    assert.equal(valid.status, 200, JSON.stringify(valid.body));
    assert.equal(valid.body.data.email, user.email);
    assert.equal(valid.body.data.passwordHash, undefined);
    assert.equal((await call(token({}, { expiresIn: -1 }))).body.code, "TOKEN_EXPIRED");
    hasSession = false;
    assert.equal((await call(token())).body.code, "INVALID_TOKEN");
    hasSession = true; user.isLocked = true;
    assert.equal((await call(token())).body.code, "ACCOUNT_LOCKED");
    user.isLocked = false; user.deletedAt = new Date();
    assert.equal((await call(token())).body.code, "INVALID_TOKEN");
  } finally {
    await new Promise((resolve) => server.close(resolve));
    RefreshToken.findOne = oldSessionFind; User.findById = oldUserFind;
    if (oldSecret === undefined) delete process.env.JWT_ACCESS_SECRET; else process.env.JWT_ACCESS_SECRET = oldSecret;
  }
});

test("requireAdmin accepts only authenticated admin role", () => {
  const check = (user) => {
    let result = "not-called";
    requireAdmin({ user }, {}, (error) => { result = error ?? "allowed"; });
    return result;
  };
  assert.equal(check(undefined).code, "UNAUTHORIZED");
  assert.equal(check({ id: "u", role: "user" }).code, "FORBIDDEN");
  assert.equal(check({ id: "a", role: "admin" }), "allowed");
});
