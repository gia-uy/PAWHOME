import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";

// Let Node's built-in TS runner resolve the extensionless imports used by Next.
registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context);
    } catch (error) {
      if (error.code === "ERR_MODULE_NOT_FOUND" && specifier.startsWith(".")) {
        return nextResolve(`${specifier}.ts`, context);
      }
      throw error;
    }
  },
});

const { loginSchema, loginResolver, registerSchema, registerResolver, newPasswordSchema, resendVerificationSchema,
  forgotPasswordSchema, resetPasswordSchema, resetPasswordResolver } = await import("../src/schemas/auth.schema.ts");
const { mockLogin, mockRegister, mockVerifyEmail, mockResendVerification, mockForgotPassword, mockResetPassword } = await import("../src/services/authMockService.ts");
const { loginScenarios, registerScenarios, mockVerificationToken, verificationScenarios, resendVerificationScenarios,
  forgotPasswordScenarios, mockResetPasswordToken, resetPasswordScenarios } = await import("../src/mocks/auth.mock.ts");
const { parseVerificationToken, remainingCooldownSeconds, RESEND_COOLDOWN_MS } = await import("../src/lib/auth-verification.ts");

test("normalizes email, keeps password bytes intact and strips extra fields", () => {
  const parsed = loginSchema.parse({ email: "  DEMO@EXAMPLE.COM  ", password: "  thử  ", role: "admin" });
  assert.deepEqual(parsed, { email: "demo@example.com", password: "  thử  " });
});

test("forgot email normalization and reset request whitelist keep the endpoint contracts distinct", () => {
  assert.deepEqual(forgotPasswordSchema.parse({ email: " DEMO@EXAMPLE.COM ", token: "not-part-of-request" }), { email: "demo@example.com" });
  const parsed = resetPasswordSchema.parse({ token: "opaque-value", password: " ab1234 ", confirmPassword: " ab1234 ", newPassword: "unused", role: "admin", email: "not-in-request@example.com" });
  assert.deepEqual(parsed, { token: "opaque-value", password: " ab1234 ", confirmPassword: " ab1234 " });
  assert.equal(resetPasswordSchema.safeParse({ token: "  ", password: "sample123", confirmPassword: "sample123" }).success, false);
});

test("reset reuses UTF-8 policy and reports confirmation mismatch when the new password changes", async () => {
  const valid = { token: "opaque-value", password: "é".repeat(35) + "a1", confirmPassword: "é".repeat(35) + "a1" };
  assert.equal(resetPasswordSchema.safeParse(valid).success, true);
  for (const password of ["abcd123", "a".repeat(72) + "1", "abcdefgh", "12345678"]) {
    assert.equal(resetPasswordSchema.safeParse({ ...valid, password, confirmPassword: password }).success, false);
  }
  const result = await resetPasswordResolver({ password: "changed123", confirmPassword: "sample123" }, {}, {});
  assert.deepEqual(result.values, {});
  assert.ok(result.errors.confirmPassword.message);
});

test("forgot mock is neutral for different emails, follows errors and refuses production", async () => {
  const previous = process.env.NODE_ENV;
  try {
    process.env.NODE_ENV = "test";
    const results = await Promise.all(forgotPasswordScenarios.map(({ value }) => mockForgotPassword({ email: "demo@example.com" }, value)));
    assert.equal(results[0].success, true); assert.equal(results[0].data, null);
    assert.deepEqual(await mockForgotPassword({ email: "another@example.com" }), results[0]);
    const codes = ["VALIDATION_ERROR", "RATE_LIMIT_EXCEEDED", "NETWORK_ERROR", "INTERNAL_ERROR"];
    for (const [index, result] of results.slice(1).entries()) {
      assert.equal(result.success, false); assert.equal(result.data, null); assert.equal(result.code, codes[index]); assert.ok(Array.isArray(result.errors));
    }
    assert.equal((await mockForgotPassword({ email: "bad" })).code, "VALIDATION_ERROR");
    process.env.NODE_ENV = "production";
    assert.equal((await mockForgotPassword({ email: "demo@example.com" })).success, false);
  } finally {
    if (previous === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = previous;
  }
});

test("reset mock only accepts its fixture, returns null success, and never runs in production", async () => {
  const previous = process.env.NODE_ENV;
  const input = { token: mockResetPasswordToken, password: "sample123", confirmPassword: "sample123" };
  try {
    process.env.NODE_ENV = "test";
    const foreign = await mockResetPassword({ ...input, token: "url-input" });
    assert.equal(foreign.code, "INVALID_TOKEN");
    const results = await Promise.all(resetPasswordScenarios.map(({ value }) => mockResetPassword(input, value)));
    assert.equal(results[0].success, true); assert.equal(results[0].data, null);
    const codes = ["TOKEN_EXPIRED", "INVALID_TOKEN", "INVALID_TOKEN", "VALIDATION_ERROR", "RATE_LIMIT_EXCEEDED", "NETWORK_ERROR", "INTERNAL_ERROR"];
    for (const [index, result] of results.slice(1).entries()) {
      assert.equal(result.success, false); assert.equal(result.data, null); assert.equal(result.code, codes[index]); assert.ok(Array.isArray(result.errors));
    }
    const invalid = await mockResetPassword({ ...input, confirmPassword: "wrong" });
    assert.equal(invalid.code, "VALIDATION_ERROR"); assert.equal(invalid.errors[0].field, "confirmPassword");
    process.env.NODE_ENV = "production";
    assert.equal((await mockResetPassword(input)).success, false);
  } finally {
    if (previous === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = previous;
  }
});

test("verification query rejects missing, empty or repeated tokens without interpreting opaque values", () => {
  assert.deepEqual(parseVerificationToken([]), { status: "missing", token: null });
  for (const values of [[""], ["   "], ["first", "second"], ["same", "same"]]) {
    assert.deepEqual(parseVerificationToken(values), { status: "invalid", token: null });
  }
  assert.deepEqual(parseVerificationToken(["opaque+value=/"]), { status: "ready", token: "opaque+value=/" });
  assert.deepEqual(parseVerificationToken([" token "]), { status: "ready", token: " token " });
});

test("cooldown uses an absolute 60-second deadline, rounds upward, catches up after background throttling", () => {
  const now = 100_000;
  const deadline = now + RESEND_COOLDOWN_MS;
  assert.equal(remainingCooldownSeconds(deadline, now), 60);
  assert.equal(remainingCooldownSeconds(deadline, now + 999), 60);
  assert.equal(remainingCooldownSeconds(deadline, deadline - 1), 1);
  assert.equal(remainingCooldownSeconds(deadline, deadline), 0);
  assert.equal(remainingCooldownSeconds(deadline, deadline + 120_000), 0);
});

test("resend shares email normalization/validation and strips unrelated fields", () => {
  assert.deepEqual(resendVerificationSchema.parse({ email: " DEMO@EXAMPLE.COM ", token: "not-a-request-field" }), { email: "demo@example.com" });
  for (const email of ["", "   ", "invalid", "a".repeat(255) + "@example.com"]) {
    assert.equal(resendVerificationSchema.safeParse({ email }).success, false);
  }
});

test("verification mock accepts only its fixture, returns contract codes, and is blocked in production", async () => {
  const previous = process.env.NODE_ENV;
  try {
    process.env.NODE_ENV = "test";
    const foreign = await mockVerifyEmail({ token: "opaque-url-input" });
    assert.equal(foreign.success, false);
    assert.equal(foreign.data, null);
    const results = await Promise.all(verificationScenarios.map(({ value }) => mockVerifyEmail({ token: mockVerificationToken }, value)));
    assert.deepEqual(results[0].data, { isEmailVerified: true });
    const codes = ["TOKEN_EXPIRED", "INVALID_TOKEN", "INVALID_TOKEN", "RATE_LIMIT_EXCEEDED", "NETWORK_ERROR", "INTERNAL_ERROR"];
    for (const [index, result] of results.slice(1).entries()) {
      assert.equal(result.success, false);
      assert.equal(result.data, null);
      assert.equal(result.code, codes[index]);
      assert.ok(Array.isArray(result.errors));
    }
    process.env.NODE_ENV = "production";
    assert.equal((await mockVerifyEmail({ token: mockVerificationToken })).success, false);
  } finally {
    if (previous === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previous;
  }
});

test("resend response is neutral and null, errors follow contract, production cannot send", async () => {
  const previous = process.env.NODE_ENV;
  try {
    process.env.NODE_ENV = "test";
    const results = await Promise.all(resendVerificationScenarios.map(({ value }) => mockResendVerification({ email: "demo@example.com" }, value)));
    assert.equal(results[0].success, true);
    assert.equal(results[0].data, null);
    assert.deepEqual(await mockResendVerification({ email: "another@example.com" }), results[0]);
    const codes = ["VALIDATION_ERROR", "RATE_LIMIT_EXCEEDED", "NETWORK_ERROR", "INTERNAL_ERROR"];
    for (const [index, result] of results.slice(1).entries()) {
      assert.equal(result.success, false);
      assert.equal(result.data, null);
      assert.equal(result.code, codes[index]);
      assert.ok(Array.isArray(result.errors));
    }
    const invalid = await mockResendVerification({ email: "invalid" });
    assert.equal(invalid.code, "VALIDATION_ERROR");
    assert.equal(invalid.errors[0].field, "email");
    process.env.NODE_ENV = "production";
    assert.equal((await mockResendVerification({ email: "demo@example.com" })).success, false);
  } finally {
    if (previous === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previous;
  }
});

const registerInput = {
  name: "Người dùng thử", email: "demo@example.com",
  password: "sample123", confirmPassword: "sample123",
};

test("registration normalizes identity fields, preserves passwords, strips system fields", () => {
  const parsed = registerSchema.parse({ ...registerInput, name: "  Diệp Nguyễn  ", email: " DEMO@EXAMPLE.COM ",
    password: " ab1234 ", confirmPassword: " ab1234 ", role: "admin", isEmailVerified: true });
  assert.deepEqual(parsed, { name: "Diệp Nguyễn", email: "demo@example.com", password: " ab1234 ", confirmPassword: " ab1234 " });
});

test("new-password policy measures exact ASCII and Unicode UTF-8 byte boundaries", () => {
  for (const valid of ["abcd1234", "a".repeat(71) + "1", "ééé1a", "é".repeat(35) + "a1", "a1" + "😀".repeat(17) + "aa"]) {
    assert.equal(newPasswordSchema.safeParse(valid).success, true, `valid byte length ${new TextEncoder().encode(valid).length}`);
  }
  for (const invalid of ["abcd123", "a".repeat(72) + "1", "é".repeat(35) + "ab1", "a1" + "😀".repeat(18), "abcdefgh", "12345678", "😀😀12"]) {
    assert.equal(newPasswordSchema.safeParse(invalid).success, false);
  }
});

test("registration checks name/email limits and exact confirmation, including after password changes", async () => {
  for (const name of ["", "   ", " a ", "a".repeat(81)]) {
    assert.equal(registerSchema.safeParse({ ...registerInput, name }).success, false);
  }
  assert.equal(registerSchema.safeParse({ ...registerInput, name: "a".repeat(80) }).success, true);
  for (const email of ["", "bad-email", "a".repeat(255) + "@example.com"]) {
    assert.equal(registerSchema.safeParse({ ...registerInput, email }).success, false);
  }
  const result = await registerResolver({ ...registerInput, password: "changed123" }, {}, {});
  assert.deepEqual(result.values, {});
  assert.ok(result.errors.confirmPassword.message);
  assert.equal(registerSchema.safeParse({ ...registerInput, confirmPassword: " sample123" }).success, false);
});

test("register mock returns only unverified registration data; scenarios and production are guarded", async () => {
  const previous = process.env.NODE_ENV;
  try {
    process.env.NODE_ENV = "test";
    const results = await Promise.all(registerScenarios.map(({ value }) => mockRegister(registerInput, value)));
    assert.equal(results[0].success, true);
    assert.match(results[0].data.userId, /^[a-f0-9]{24}$/);
    assert.deepEqual(Object.keys(results[0].data).sort(), ["isEmailVerified", "userId"]);
    assert.equal(results[0].data.isEmailVerified, false);
    const codes = ["EMAIL_ALREADY_EXISTS", "VALIDATION_ERROR", "RATE_LIMIT_EXCEEDED", "NETWORK_ERROR", "INTERNAL_ERROR"];
    for (const [index, result] of results.slice(1).entries()) {
      assert.equal(result.success, false);
      assert.equal(result.data, null);
      assert.equal(result.code, codes[index]);
      assert.ok(Array.isArray(result.errors));
    }
    assert.equal(results[1].errors[0].field, "email");
    assert.equal(results[2].errors[0].field, "name");
    const invalid = await mockRegister({ ...registerInput, confirmPassword: "wrong" });
    assert.equal(invalid.code, "VALIDATION_ERROR");
    assert.equal(invalid.errors[0].field, "confirmPassword");
    process.env.NODE_ENV = "production";
    const blocked = await mockRegister(registerInput);
    assert.equal(blocked.success, false);
    assert.equal(blocked.data, null);
  } finally {
    if (previous === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previous;
  }
});

test("login accepts existing short credentials; new-password policy belongs to register/reset", () => {
  assert.equal(loginSchema.safeParse({ email: "demo@example.com", password: "x" }).success, true);
  assert.equal(loginSchema.safeParse({ email: "demo@example.com", password: "" }).success, false);
});

test("RHF resolver returns field errors and no submitted values on invalid form", async () => {
  const result = await loginResolver({ email: "sai", password: "" }, {}, {});
  assert.deepEqual(result.values, {});
  assert.ok(result.errors.email.message);
  assert.ok(result.errors.password.message);
});

test("mock has contract envelopes for each scenario and production cannot receive AuthData", async () => {
  const previous = process.env.NODE_ENV;
  const input = { email: "demo@example.com", password: "sample" };
  try {
    process.env.NODE_ENV = "test";
    const results = await Promise.all(loginScenarios.map(({ value }) => mockLogin(input, value)));
    assert.equal(results[0].success, true);
    assert.match(results[0].data.user._id, /^[a-f0-9]{24}$/);
    assert.equal(results[0].data.user.role, "user");
    const codes = ["INVALID_CREDENTIALS", "EMAIL_NOT_VERIFIED", "ACCOUNT_LOCKED", "VALIDATION_ERROR", "RATE_LIMIT_EXCEEDED", "NETWORK_ERROR"];
    for (const [index, result] of results.slice(1).entries()) {
      assert.equal(result.success, false);
      assert.equal(result.data, null);
      assert.equal(result.code, codes[index]);
      assert.ok(Array.isArray(result.errors));
    }
    assert.equal(results[4].errors[0].field, "email");

    process.env.NODE_ENV = "production";
    const blocked = await mockLogin(input);
    assert.equal(blocked.success, false);
    assert.equal(blocked.data, null);
  } finally {
    if (previous === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previous;
  }
});
