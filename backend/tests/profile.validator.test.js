import test from "node:test";
import assert from "node:assert/strict";
import { validateProfilePatch } from "../src/validators/profile.validator.js";

test("profile patch accepts only editable text fields and normalizes name", () => {
  assert.deepEqual(validateProfilePatch({ name: "  Lan  ", phone: null, bio: "Thích mèo" }), { name: "Lan", phone: null, bio: "Thích mèo" });
  for (const field of ["email", "role", "isEmailVerified", "avatarId"]) {
    assert.throws(() => validateProfilePatch({ [field]: "value" }), { code: "VALIDATION_ERROR" });
  }
});

test("profile patch rejects bad phone, long bio and empty update", () => {
  assert.throws(() => validateProfilePatch({ phone: "123" }), { code: "VALIDATION_ERROR" });
  assert.throws(() => validateProfilePatch({ bio: "a".repeat(301) }), { code: "VALIDATION_ERROR" });
  assert.throws(() => validateProfilePatch({}), { code: "VALIDATION_ERROR" });
});
