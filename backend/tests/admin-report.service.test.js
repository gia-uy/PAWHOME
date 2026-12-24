import test from "node:test";
import assert from "node:assert/strict";
import { createAdminReportService } from "../src/services/admin-report.service.js";

const id = "690000000000000000000001";
const postId = "690000000000000000000002";
const adminId = "690000000000000000000003";

function fixture() {
  const row = {
    _id: id, postId, reporterId: id, reason: "spam", description: null,
    status: "pending", createdAt: new Date("2026-12-22T00:00:00.000Z"),
    updatedAt: new Date("2026-12-22T00:00:00.000Z"),
    resolutionNote: null, resolvedAt: null, resolvedBy: null, deletedAt: null,
  };
  const reports = {
    async findOneAndUpdate(filter, update) {
      if (row.status !== "pending" || filter.status !== "pending") return null;
      Object.assign(row, update.$set);
      return row;
    },
    async exists() { return true; },
  };
  const service = createAdminReportService({
    reports,
    users: { async findById() { return { _id: id, name: "Người báo cáo" }; } },
    getPostSummary: async () => ({ _id: postId, title: "Bài đăng", authorId: adminId, coverUrl: null }),
  });
  return { service, row };
}

test("xử lý báo cáo không tác động bài lưu trạng thái thật và chặn xử lý lặp", async () => {
  const { service, row } = fixture();
  const result = await service.resolve(id, adminId, { status: "resolved", action: "none", resolutionNote: "Đã xem" });
  assert.equal(result.status, "resolved");
  assert.equal(result.resolvedBy, adminId);
  assert.equal(result.resolutionNote, "Đã xem");
  assert.equal(row.status, "resolved");
  await assert.rejects(service.resolve(id, adminId, { status: "rejected", action: "none" }), (error) => error.code === "REPORT_ALREADY_PROCESSED");
});

test("không đánh dấu đã xử lý khi chưa có Admin Post Service để ẩn bài", async () => {
  const { service, row } = fixture();
  await assert.rejects(service.resolve(id, adminId, { status: "resolved", action: "hide_post" }), (error) => error.code === "SERVICE_UNAVAILABLE");
  assert.equal(row.status, "pending");
});

test("ẩn bài trong transaction rồi mới đánh dấu báo cáo và revalidate sau commit", async () => {
  const calls = [];
  const row = {
    _id: id, postId, reporterId: id, reason: "spam", description: null,
    status: "pending", createdAt: new Date(), updatedAt: new Date(),
    resolutionNote: null, resolvedAt: null, resolvedBy: null, deletedAt: null,
  };
  const session = {};
  const service = createAdminReportService({
    reports: {
      findOne() { return { session: async () => row }; },
      async findOneAndUpdate(_filter, update, options) {
        assert.equal(options.session, session);
        calls.push("report");
        Object.assign(row, update.$set);
        return row;
      },
    },
    users: { async findById() { return null; } },
    getPostSummary: async () => ({ _id: postId, title: "Bài đăng" }),
    setPostVisibility: async (input) => { assert.equal(input.session, session); calls.push("post"); },
    deletePostByAdmin: async () => { throw new Error("Unexpected delete"); },
    revalidatePosts: async () => { calls.push("revalidate"); },
    runTransaction: async (work) => {
      calls.push("begin");
      const result = await work(session);
      calls.push("commit");
      return result;
    },
  });
  const result = await service.resolve(id, adminId, { status: "resolved", action: "hide_post" });
  assert.equal(result.status, "resolved");
  assert.deepEqual(calls, ["begin", "post", "report", "commit", "revalidate"]);
});

test("Post Service lỗi thì Report vẫn pending và không revalidate", async () => {
  let reportUpdated = false;
  let revalidated = false;
  const service = createAdminReportService({
    reports: {
      findOne() { return { session: async () => ({ postId }) }; },
      async findOneAndUpdate() { reportUpdated = true; },
    },
    getPostSummary: async () => null,
    setPostVisibility: async () => { throw new Error("Post mutation failed"); },
    deletePostByAdmin: async () => {},
    revalidatePosts: async () => { revalidated = true; },
    runTransaction: async (work) => work({}),
  });
  await assert.rejects(service.resolve(id, adminId, { status: "resolved", action: "hide_post" }), /Post mutation failed/);
  assert.equal(reportUpdated, false);
  assert.equal(revalidated, false);
});
