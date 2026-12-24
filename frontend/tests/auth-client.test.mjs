import assert from "node:assert/strict";
import test from "node:test";
import { AxiosError } from "axios";
import { apiClient, setApiAccessToken, setApiRefreshHandler } from "../src/lib/apiClient.ts";

test("private request refreshes once for expired access and retries with new Bearer", async () => {
  const originalAdapter = apiClient.defaults.adapter;
  const seen = [];
  let refreshCount = 0;
  apiClient.defaults.adapter = async (config) => {
    seen.push(config.headers.get("Authorization"));
    if (seen.length === 1) {
      const response = { status: 401, data: { success: false, code: "TOKEN_EXPIRED", message: "expired" }, config, headers: {}, statusText: "Unauthorized" };
      throw new AxiosError("expired", "ERR_BAD_RESPONSE", config, {}, response);
    }
    return { status: 200, data: { success: true, data: { name: "An" }, message: "ok" }, config, headers: {}, statusText: "OK" };
  };
  setApiAccessToken("old-access");
  setApiRefreshHandler(async () => { refreshCount += 1; setApiAccessToken("new-access"); return { success: true, data: { accessToken: "new-access", user: {} }, message: "ok" }; });
  try {
    const response = await apiClient.get("/users/me");
    assert.equal(response.data.data.name, "An");
    assert.deepEqual(seen, ["Bearer old-access", "Bearer new-access"]);
    assert.equal(refreshCount, 1);
  } finally {
    apiClient.defaults.adapter = originalAdapter; setApiAccessToken(null); setApiRefreshHandler(null);
  }
});

test("403 does not refresh or retry", async () => {
  const originalAdapter = apiClient.defaults.adapter;
  let calls = 0;
  let refreshed = false;
  apiClient.defaults.adapter = async (config) => {
    calls += 1;
    const response = { status: 403, data: { success: false, code: "FORBIDDEN", message: "forbidden" }, config, headers: {}, statusText: "Forbidden" };
    throw new AxiosError("forbidden", "ERR_BAD_RESPONSE", config, {}, response);
  };
  setApiRefreshHandler(async () => { refreshed = true; return { success: false, data: null, code: "INVALID_TOKEN", message: "invalid", errors: [] }; });
  try {
    await assert.rejects(apiClient.get("/users/me"));
    assert.equal(calls, 1);
    assert.equal(refreshed, false);
  } finally { apiClient.defaults.adapter = originalAdapter; setApiRefreshHandler(null); }
});
