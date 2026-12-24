import test from "node:test";
import assert from "node:assert/strict";
import { createAdminReportService } from "../src/services/admin-report.service.js";
import { createAdminPostMutationService } from "../src/services/post.service.js";

const reportId = "690000000000000000000001";
const postId = "690000000000000000000002";
const adminId = "690000000000000000000003";
const reporterId = "690000000000000000000004";

function fixture() {
  const events = [];
  const session = {};
  let post = {
    _id: postId, authorId: reporterId, type: "lost", title: "Bài kiểm thử",
    status: "active", isHidden: false, deletedAt: null, coverUrl: null,
  };
  let report = {
    _id: reportId, postId, reporterId, reason: "spam", description: null,
    status: "pending", resolutionNote: null, resolvedAt: null, resolvedBy: null,
    deletedAt: null, createdAt: new Date("2026-12-24T00:00:00Z"),
    updatedAt: new Date("2026-12-24T00:00:00Z"),
  };
  const getPostSummary = async () => ({ ...post });
  const postService = createAdminPostMutationService({
    PostModel: {
      db: { readyState: 1 },
      findOneAndUpdate(_filter, update, options) {
        assert.equal(options.session, session);
        return { async exec() {
          events.push("post-write");
          post = { ...post, ...update.$set };
          return { ...post };
        } };
      },
    },
    UserModel: {
      findOne() {
        return {
          select() { return this; },
          session(value) { assert.equal(value, session); return this; },
          async exec() { return { _id: adminId }; },
        };
      },
    },
    getSummary: getPostSummary,
    revalidate: async () => { throw new Error("Post Service must not revalidate inside report transaction"); },
  });
  const service = createAdminReportService({
    reports: {
      findOne() {
        return { async session(value) {
          assert.equal(value, session);
          return report.status === "pending" ? report : null;
        } };
      },
      async findOneAndUpdate(_filter, update, options) {
        assert.equal(options.session, session);
        events.push("report-write");
        report = { ...report, ...update.$set };
        return report;
      },
    },
    users: { async findById() { return { _id: reporterId, name: "Người báo cáo" }; } },
    getPostSummary,
    setPostVisibility: postService.setPostVisibility,
    deletePostByAdmin: postService.deletePostByAdmin,
    revalidatePosts: async () => { events.push("revalidate"); },
    runTransaction: async (work) => {
      events.push("begin");
      const result = await work(session);
      events.push("commit");
      return result;
    },
  });
  return { service, events, getPost: () => post, getReport: () => report };
}

test("ẩn bài từ báo cáo cập nhật Post và Report trước khi revalidate", async () => {
  const f = fixture();
  const result = await f.service.resolve(reportId, adminId, {
    status: "resolved", action: "hide_post", resolutionNote: "Đã kiểm tra",
  });
  assert.equal(f.getPost().isHidden, true);
  assert.equal(f.getPost().deletedAt, null);
  assert.equal(f.getReport().status, "resolved");
  assert.equal(result.post.isHidden, true);
  assert.deepEqual(f.events, ["begin", "post-write", "report-write", "commit", "revalidate"]);
});

test("xóa bài từ báo cáo đánh dấu Post đã xóa và chỉ revalidate sau commit", async () => {
  const f = fixture();
  const result = await f.service.resolve(reportId, adminId, {
    status: "resolved", action: "delete_post", resolutionNote: "Bài vi phạm",
  });
  assert.equal(f.getPost().isHidden, false);
  assert.ok(f.getPost().deletedAt instanceof Date);
  assert.equal(f.getReport().status, "resolved");
  assert.equal(result.post.deletedAt, f.getPost().deletedAt);
  assert.deepEqual(f.events, ["begin", "post-write", "report-write", "commit", "revalidate"]);
});
