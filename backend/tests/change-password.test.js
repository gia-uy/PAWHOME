import assert from "node:assert/strict";
import { createServer } from "node:http";
import test from "node:test";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import app from "../src/app.js";
import { User } from "../src/models/user.model.js";
import { RefreshToken } from "../src/models/refresh-token.model.js";
import { changePassword } from "../src/services/user.service.js";
import { validateChangePassword } from "../src/validators/auth.validator.js";

test("change-password validator reuses password policy and rejects extra fields", () => {
  assert.deepEqual(validateChangePassword({ currentPassword: "oldpass123", newPassword: "newpass123", confirmPassword: "newpass123" }),
    { currentPassword: "oldpass123", newPassword: "newpass123" });
  assert.throws(() => validateChangePassword({ currentPassword: "oldpass123", newPassword: "abcdefgh", confirmPassword: "abcdefgh", role: "admin" }),
    (error) => error.code === "VALIDATION_ERROR" && error.errors.some(({ field }) => field === "newPassword") && error.errors.some(({ field }) => field === "role"));
});

test("password change checks current hash, updates password and revokes all refresh sessions", async () => {
  const previous = { find: User.findById, update: User.findOneAndUpdate,
    revoke: RefreshToken.updateMany, transaction: mongoose.connection.transaction };
  const originalHash = await bcrypt.hash("oldpass123", 4);
  const user = { passwordHash: originalHash, isLocked: false, isEmailVerified: true, deletedAt: null };
  let nextHash;
  let revoked = false;
  User.findById = () => ({ select: async () => user });
  User.findOneAndUpdate = async (filter, update, options) => {
    assert.equal(filter.passwordHash, originalHash);
    assert.ok(options.session);
    nextHash = update.$set.passwordHash;
    return user;
  };
  RefreshToken.updateMany = async (filter, update, options) => {
    assert.equal(filter.userId, "user-id");
    assert.equal(update.$set.revokedAt instanceof Date, true);
    assert.ok(options.session);
    revoked = true;
  };
  mongoose.connection.transaction = async (callback) => callback({ test: true });
  try {
    await assert.rejects(changePassword("user-id", { currentPassword: "wrong123", newPassword: "newpass123", confirmPassword: "newpass123" }),
      { code: "INVALID_CREDENTIALS" });
    assert.equal(nextHash, undefined);
    assert.equal(revoked, false);
    assert.equal(await changePassword("user-id", { currentPassword: "oldpass123", newPassword: "newpass123", confirmPassword: "newpass123" }), null);
    assert.equal(await bcrypt.compare("newpass123", nextHash), true);
    assert.equal(revoked, true);
  } finally {
    User.findById = previous.find; User.findOneAndUpdate = previous.update;
    RefreshToken.updateMany = previous.revoke; mongoose.connection.transaction = previous.transaction;
  }
});

test("password endpoint requires authentication", async () => {
  const server = createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  try {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/users/me/password`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword: "oldpass123", newPassword: "newpass123", confirmPassword: "newpass123" }),
    });
    assert.equal(response.status, 401);
  } finally { await new Promise((resolve) => server.close(resolve)); }
});
