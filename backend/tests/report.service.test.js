import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { validateReportInput } from "../src/validators/report.validator.js";
import { createReportService } from "../src/services/report.service.js";

const reporterId = new mongoose.Types.ObjectId().toString();
const ownerId = new mongoose.Types.ObjectId().toString();
const postId = new mongoose.Types.ObjectId().toString();

test("seven reasons validate and other requires a description", () => {
  for (const reason of ["misleading", "scam", "inappropriate", "animal_abuse", "spam", "commercial"]) assert.equal(validateReportInput({ postId, reason }).reason, reason);
  assert.throws(() => validateReportInput({ postId, reason: "other" }), { code: "VALIDATION_ERROR" });
  assert.throws(() => validateReportInput({ postId, reason: "scam", description: "a".repeat(501) }), { code: "VALIDATION_ERROR" });
  assert.throws(() => validateReportInput({ postId, reason: "scam", reporterId }), { code: "VALIDATION_ERROR" });
});

test("report service rejects self reports, duplicate pending and races", async () => {
  const post = { _id: postId, authorId: ownerId, deletedAt: null };
  let duplicate = false;
  const reports = {
    exists: async () => duplicate,
    create: async (input) => ({ ...input, _id: new mongoose.Types.ObjectId(), status: "pending", createdAt: new Date() }),
  };
  const service = createReportService({ getPostSummary: async () => post, reports });
  await assert.rejects(service.create(ownerId, { postId, reason: "spam" }), { code: "SELF_REPORT" });
  const created = await service.create(reporterId, { postId, reason: "spam" });
  assert.equal(created.status, "pending");
  assert.equal(created.postId, postId);
  duplicate = true;
  await assert.rejects(service.create(reporterId, { postId, reason: "spam" }), { code: "DUPLICATE_REPORT" });
  duplicate = false;
  reports.create = async () => { const error = new Error("duplicate"); error.code = 11000; throw error; };
  await assert.rejects(service.create(reporterId, { postId, reason: "spam" }), { code: "DUPLICATE_REPORT" });
});

test("mine queries only the authenticated reporter", async () => {
  let observed;
  const reports = {
    countDocuments: async (query) => { observed = query; return 0; },
    find: () => ({ sort: () => ({ skip: () => ({ limit: async () => [] }) }) }),
  };
  const service = createReportService({ getPostSummary: async () => null, reports });
  const page = await service.mine(reporterId, 1, 12);
  assert.equal(String(observed.reporterId), reporterId);
  assert.equal(observed.deletedAt, null);
  assert.deepEqual(page.items, []);
  assert.equal(page.totalPages, 0);
});
