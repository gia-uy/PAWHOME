import assert from "node:assert/strict";
import test from "node:test";
import { User } from "../src/models/user.model.js";
import { assertSeedTarget, runSeed } from "../src/seeds/index.js";
import { seedUsers, seedUsersFixture, validateSeedPassword } from "../src/seeds/users.seed.js";

test("seed targets only named dev/integration DBs and never runs in production", async () => {
  for (const name of ["pawhome_tv1_dev", "pawhome_tv2_dev", "pawhome_integration"]) assert.doesNotThrow(() => assertSeedTarget(name));
  for (const name of ["pawhome", "production", "test", ""]) assert.throws(() => assertSeedTarget(name));
  assert.equal(validateSeedPassword("sample123"), true);
  assert.equal(validateSeedPassword("short"), false);
  const oldNodeEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = "production";
  try { await assert.rejects(runSeed({ password: "sample123" }), /production/); }
  finally { if (oldNodeEnv === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = oldNodeEnv; }
});

test("user seed is idempotent, creates one admin/fourteen users and does not overwrite collisions", async () => {
  const originalInit = User.init;
  const originalFind = User.findOne;
  const originalSave = User.prototype.save;
  const existing = new Map();
  User.init = async () => {};
  User.findOne = async (filter) => existing.get(filter.$or[0]._id) ?? null;
  User.prototype.save = async function () { existing.set(this._id.toString(), this); return this; };
  try {
    assert.equal(seedUsersFixture.filter((item) => item.role === "admin").length, 1);
    assert.equal(seedUsersFixture.filter((item) => item.role === "user").length, 14);
    assert.equal(seedUsersFixture.filter((item) => item.role === "user" && item.isEmailVerified && !item.isLocked).length, 12);
    assert.deepEqual(await seedUsers("sample123"), { total: 15, inserted: 15 });
    assert.deepEqual(await seedUsers("sample123"), { total: 15, inserted: 0 });
    existing.set(seedUsersFixture[0]._id, { _id: { toString: () => seedUsersFixture[0]._id }, email: "someone@example.invalid", role: "user" });
    await assert.rejects(seedUsers("sample123"), /Không ghi đè/);
  } finally { User.init = originalInit; User.findOne = originalFind; User.prototype.save = originalSave; }
});
