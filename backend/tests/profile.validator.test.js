import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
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

test("profile location must be a valid province and ward pair; avatar accepts an ObjectId", () => {
  const locations = JSON.parse(readFileSync(new URL("../../shared/locations.json", import.meta.url), "utf8").replace(/^\uFEFF/, ""));
  const city = locations.provinces[0].code;
  const area = locations.provinces[0].wards[0].code;
  assert.deepEqual(validateProfilePatch({ city, area, avatarId: "507f1f77bcf86cd799439011" }), { city, area, avatarId: "507f1f77bcf86cd799439011" });
  assert.deepEqual(validateProfilePatch({ city: null, area: null }), { city: null, area: null });
  assert.throws(() => validateProfilePatch({ city }), { code: "VALIDATION_ERROR" });
  assert.throws(() => validateProfilePatch({ city, area: "99999" }), { code: "VALIDATION_ERROR" });
  assert.throws(() => validateProfilePatch({ city: null, area }), { code: "VALIDATION_ERROR" });
});
