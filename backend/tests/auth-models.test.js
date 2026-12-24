import assert from "node:assert/strict";
import test from "node:test";
import { User } from "../src/models/user.model.js";
import { RefreshToken } from "../src/models/refresh-token.model.js";
import { PasswordResetToken } from "../src/models/password-reset-token.model.js";
import { EmailVerificationToken } from "../src/models/email-verification-token.model.js";

test("Auth models use only the four approved collections and fields", () => {
  const expected = [
    [User, "users", ["_id", "name", "email", "passwordHash", "avatarId", "phone", "bio", "city", "area", "role", "isLocked", "isEmailVerified", "emailVerifiedAt", "deletedAt", "createdAt", "updatedAt", "__v"]],
    [RefreshToken, "refreshtokens", ["_id", "userId", "tokenHash", "expiresAt", "revokedAt", "createdAt", "__v"]],
    [PasswordResetToken, "passwordresettokens", ["_id", "userId", "tokenHash", "expiresAt", "usedAt", "createdAt", "__v"]],
    [EmailVerificationToken, "emailverificationtokens", ["_id", "userId", "tokenHash", "expiresAt", "usedAt", "createdAt", "__v"]],
  ];
  for (const [model, collection, fields] of expected) {
    assert.equal(model.collection.name, collection);
    assert.deepEqual(Object.keys(model.schema.paths).sort(), fields.sort());
  }
});

test("email and token hashes are unique, and token expiry uses TTL", () => {
  assert.equal(User.schema.path("email").options.unique, true);
  for (const model of [RefreshToken, PasswordResetToken, EmailVerificationToken]) {
    assert.equal(model.schema.path("tokenHash").options.unique, true);
    assert.equal(model.schema.path("tokenHash").options.select, false);
    assert.ok(model.schema.indexes().some(([fields, options]) => fields.expiresAt === 1 && options.expireAfterSeconds === 0));
  }
});

test("new users default to unverified and unlocked; email is normalized", async () => {
  const user = new User({ name: "Minh Huy", email: "  Minh@Example.Com  ", passwordHash: "hash" });
  assert.equal(user.email, "minh@example.com");
  assert.equal(user.role, "user");
  assert.equal(user.isLocked, false);
  assert.equal(user.isEmailVerified, false);
  assert.equal(user.deletedAt, null);
  await user.validate();
});
