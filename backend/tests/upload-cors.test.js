import test from "node:test";
import assert from "node:assert/strict";
import { uploadCors } from "../src/middleware/upload-cors.middleware.js";

test("upload CORS permits only configured frontend origin", () => {
  const previous = process.env.FRONTEND_URL;
  process.env.FRONTEND_URL = "http://localhost:3000";
  try {
    function check(origin, method) {
      const headers = {};
      let status;
      let nextCalled = false;
      const req = { method, get: () => origin };
      const res = { vary: () => {}, set: (key, value) => { headers[key] = value; }, sendStatus: (code) => { status = code; } };
      uploadCors(req, res, () => { nextCalled = true; });
      return { headers, status, nextCalled };
    }
    assert.equal(check("http://localhost:3000", "OPTIONS").status, 204);
    assert.equal(check("http://localhost:3000", "OPTIONS").headers["Access-Control-Allow-Origin"], "http://localhost:3000");
    assert.equal(check("https://other.example", "OPTIONS").status, 403);
    assert.equal(check("https://other.example", "POST").headers["Access-Control-Allow-Origin"], undefined);
    assert.equal(check(undefined, "POST").nextCalled, true);
  } finally { if (previous === undefined) delete process.env.FRONTEND_URL; else process.env.FRONTEND_URL = previous; }
});
