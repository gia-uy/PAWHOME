import assert from "node:assert/strict";
import test from "node:test";
import { POST } from "../src/app/api/auth/[endpoint]/route.ts";
import { GET as getMe } from "../src/app/api/users/me/route.ts";
import { PATCH as changePassword } from "../src/app/api/users/me/password/route.ts";

const context = (endpoint) => ({ params: Promise.resolve({ endpoint }) });

test("Auth proxy rejects endpoints that are not integrated", async () => {
  const response = await POST(new Request("http://localhost:3000/api/auth/unknown", { method: "POST", body: "{}" }), context("unknown"));
  assert.equal(response.status, 404);
  assert.equal((await response.json()).code, "NOT_FOUND");
});

test("Auth proxy forwards refresh cookie and returns rotated Set-Cookie", async () => {
  const previousUrl = process.env.API_URL;
  const originalFetch = globalThis.fetch;
  process.env.API_URL = "http://localhost:5000";
  let forwarded;
  globalThis.fetch = async (_url, options) => {
    forwarded = options;
    return new Response('{"success":true,"data":null,"message":"ok"}', { headers: { "Set-Cookie": "pawhome_refresh=new; HttpOnly; Path=/api/auth" } });
  };
  try {
    const request = new Request("http://localhost:3000/api/auth/refresh", { method: "POST", headers: { Origin: "http://localhost:3000", Cookie: "pawhome_refresh=old" }, body: "{}" });
    const response = await POST(request, context("refresh"));
    assert.equal(forwarded.headers.Cookie, "pawhome_refresh=old");
    assert.equal(forwarded.headers.Origin, "http://localhost:3000");
    assert.match(response.headers.get("set-cookie"), /pawhome_refresh=new/);
  } finally {
    globalThis.fetch = originalFetch;
    if (previousUrl === undefined) delete process.env.API_URL; else process.env.API_URL = previousUrl;
  }
});

test("me proxy sends only the access token and preserves an auth error", async () => {
  const previousUrl = process.env.API_URL;
  const originalFetch = globalThis.fetch;
  process.env.API_URL = "http://localhost:5000";
  let forwarded;
  globalThis.fetch = async (_url, options) => {
    forwarded = options;
    return Response.json({ success: false, data: null, message: "Hết hạn", code: "TOKEN_EXPIRED", errors: [] }, { status: 401 });
  };
  try {
    const request = new Request("http://localhost:3000/api/users/me", { headers: { Authorization: "Bearer test-access", Cookie: "pawhome_refresh=private" } });
    const response = await getMe(request);
    assert.equal(forwarded.headers.Authorization, "Bearer test-access");
    assert.equal(forwarded.headers.Cookie, undefined);
    assert.equal(response.status, 401);
    assert.equal((await response.json()).code, "TOKEN_EXPIRED");
  } finally {
    globalThis.fetch = originalFetch;
    if (previousUrl === undefined) delete process.env.API_URL; else process.env.API_URL = previousUrl;
  }
});

test("Auth proxy forwards the request and preserves backend error status", async () => {
  const previousUrl = process.env.API_URL;
  const originalFetch = globalThis.fetch;
  process.env.API_URL = "http://localhost:5000";
  let forwarded;
  globalThis.fetch = async (url, options) => {
    forwarded = { url: url.toString(), options };
    return new Response(JSON.stringify({ success: false, data: null, message: "Email đã đăng ký", code: "EMAIL_ALREADY_EXISTS", errors: [] }),
      { status: 409, headers: { "Content-Type": "application/json" } });
  };
  try {
    const response = await POST(new Request("http://localhost:3000/api/auth/register", { method: "POST", body: '{"email":"test@example.com"}' }), context("register"));
    assert.equal(forwarded.url, "http://localhost:5000/api/auth/register");
    assert.equal(forwarded.options.body, '{"email":"test@example.com"}');
    assert.equal(response.status, 409);
    assert.equal((await response.json()).code, "EMAIL_ALREADY_EXISTS");
  } finally {
    globalThis.fetch = originalFetch;
    if (previousUrl === undefined) delete process.env.API_URL;
    else process.env.API_URL = previousUrl;
  }
});

test("Auth proxy permits password recovery endpoints", async () => {
  const previousUrl = process.env.API_URL;
  const originalFetch = globalThis.fetch;
  process.env.API_URL = "http://localhost:5000";
  const calls = [];
  globalThis.fetch = async (url) => { calls.push(url.toString()); return Response.json({ success: true, data: null, message: "ok" }); };
  try {
    for (const endpoint of ["forgot-password", "reset-password"]) {
      const response = await POST(new Request(`http://localhost:3000/api/auth/${endpoint}`, { method: "POST", body: "{}" }), context(endpoint));
      assert.equal(response.status, 200);
    }
    assert.deepEqual(calls, ["http://localhost:5000/api/auth/forgot-password", "http://localhost:5000/api/auth/reset-password"]);
  } finally {
    globalThis.fetch = originalFetch;
    if (previousUrl === undefined) delete process.env.API_URL; else process.env.API_URL = previousUrl;
  }
});

test("password proxy requires bearer and forwards only auth plus request body", async () => {
  const previousUrl = process.env.API_URL;
  const originalFetch = globalThis.fetch;
  process.env.API_URL = "http://localhost:5000";
  let forwarded;
  globalThis.fetch = async (url, options) => {
    forwarded = { url: url.toString(), options };
    return Response.json({ success: true, data: null, message: "Đã đổi mật khẩu" });
  };
  try {
    const body = JSON.stringify({ currentPassword: "oldpass123", newPassword: "newpass123", confirmPassword: "newpass123" });
    const url = "http://localhost:3000/api/users/me/password";
    assert.equal((await changePassword(new Request(url, { method: "PATCH", body }))).status, 401);
    const response = await changePassword(new Request(url, { method: "PATCH", body,
      headers: { Authorization: "Bearer test-access", Cookie: "pawhome_refresh=private" } }));
    assert.equal(response.status, 200);
    assert.equal(forwarded.url, "http://localhost:5000/api/users/me/password");
    assert.equal(forwarded.options.method, "PATCH");
    assert.equal(forwarded.options.headers.Authorization, "Bearer test-access");
    assert.equal(forwarded.options.headers.Cookie, undefined);
    assert.equal(forwarded.options.body, body);
  } finally {
    globalThis.fetch = originalFetch;
    if (previousUrl === undefined) delete process.env.API_URL; else process.env.API_URL = previousUrl;
  }
});
