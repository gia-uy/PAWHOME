import { Report, REPORT_REASONS } from "../models/report.model.js";
import { User } from "../models/user.model.js";
import { AppError } from "../utils/appError.js";

const validId = (value) => typeof value === "string" && /^[a-f\d]{24}$/i.test(value);
const invalid = (field) => new AppError(400, "VALIDATION_ERROR", "Dữ liệu không hợp lệ.", [{ field, message: "Giá trị không hợp lệ." }]);

function dateBoundary(value, field) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw invalid(field);
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) throw invalid(field);
  return new Date(`${value}T00:00:00+07:00`);
}

export function createAdminReportService({
  getPostSummary,
  reports = Report,
  users = User,
  setPostVisibility = null,
  deletePostByAdmin = null,
  revalidatePosts = null,
  runTransaction = (work) => Report.db.transaction(work),
}) {
  if (typeof getPostSummary !== "function") throw new TypeError("getPostSummary is required");

  async function dto(row) {
    const [reporter, post] = await Promise.all([
      users.findById(row.reporterId),
      getPostSummary(String(row.postId)),
    ]);
    return {
      _id: String(row._id),
      postId: String(row.postId),
      reason: row.reason,
      description: row.description ?? null,
      status: row.status,
      createdAt: row.createdAt.toISOString(),
      resolutionNote: row.resolutionNote ?? null,
      resolvedAt: row.resolvedAt?.toISOString() ?? null,
      reporter: reporter ? { _id: String(reporter._id), name: reporter.name, avatarUrl: null } : null,
      post: post ?? null,
      resolvedBy: row.resolvedBy ? String(row.resolvedBy) : null,
      deletedAt: row.deletedAt?.toISOString() ?? null,
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  async function list(query) {
    const page = query.page === undefined ? 1 : Number(query.page);
    const limit = query.limit === undefined ? 20 : Number(query.limit);
    if (!Number.isInteger(page) || page < 1) throw invalid("page");
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw invalid("limit");
    if (query.status !== undefined && !["all", "pending", "resolved", "rejected"].includes(query.status)) throw invalid("status");
    if (query.reason !== undefined && !["all", ...REPORT_REASONS].includes(query.reason)) throw invalid("reason");
    const filter = { deletedAt: null };
    if (query.status && query.status !== "all") filter.status = query.status;
    if (query.reason && query.reason !== "all") filter.reason = query.reason;
    if (query.from || query.to) {
      filter.createdAt = {};
      if (query.from) filter.createdAt.$gte = dateBoundary(query.from, "from");
      if (query.to) {
        const end = dateBoundary(query.to, "to");
        end.setUTCDate(end.getUTCDate() + 1);
        filter.createdAt.$lt = end;
      }
      if (filter.createdAt.$gte && filter.createdAt.$lt && filter.createdAt.$gte >= filter.createdAt.$lt) throw invalid("to");
    }
    const [total, rows] = await Promise.all([
      reports.countDocuments(filter),
      reports.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit),
    ]);
    return { items: await Promise.all(rows.map(dto)), page, limit, total, totalPages: Math.ceil(total / limit) };
  }

  async function detail(id) {
    if (!validId(id)) throw invalid("id");
    const row = await reports.findOne({ _id: id, deletedAt: null });
    if (!row) throw new AppError(404, "NOT_FOUND", "Không tìm thấy báo cáo.");
    return dto(row);
  }

  async function resolve(id, adminId, input) {
    if (!validId(id)) throw invalid("id");
    if (!input || typeof input !== "object" || Array.isArray(input)) throw invalid("body");
    if (Object.keys(input).some((key) => !["status", "action", "resolutionNote"].includes(key))) throw invalid("body");
    if (!["resolved", "rejected"].includes(input.status)) throw invalid("status");
    if (!["none", "hide_post", "delete_post"].includes(input.action)) throw invalid("action");
    if (input.status === "rejected" && input.action !== "none") throw invalid("action");
    if (input.resolutionNote !== undefined && input.resolutionNote !== null && (typeof input.resolutionNote !== "string" || input.resolutionNote.trim().length > 500)) throw invalid("resolutionNote");
    if (input.action !== "none" && (!setPostVisibility || !deletePostByAdmin || !revalidatePosts)) {
      throw new AppError(503, "SERVICE_UNAVAILABLE", "Chưa thể ẩn hoặc xóa bài từ báo cáo. Cần tích hợp Admin Post Service.");
    }
    const update = { $set: { status: input.status, resolutionNote: input.resolutionNote?.trim() || null, resolvedBy: adminId, resolvedAt: new Date() } };
    const row = input.action === "none"
      ? await reports.findOneAndUpdate({ _id: id, status: "pending", deletedAt: null }, update, { returnDocument: "after" })
      : await runTransaction(async (session) => {
        const pending = await reports.findOne({ _id: id, status: "pending", deletedAt: null }).session(session);
        if (!pending) return null;
        if (input.action === "hide_post") await setPostVisibility({ postId: String(pending.postId), isHidden: true, actorId: adminId, session });
        else await deletePostByAdmin({ postId: String(pending.postId), actorId: adminId, session });
        return reports.findOneAndUpdate(
          { _id: id, status: "pending", deletedAt: null },
          update,
          { returnDocument: "after", session },
        );
      });
    if (!row) {
      if (await reports.exists({ _id: id, deletedAt: null })) throw new AppError(409, "REPORT_ALREADY_PROCESSED", "Báo cáo đã được xử lý.");
      throw new AppError(404, "NOT_FOUND", "Không tìm thấy báo cáo.");
    }
    if (input.action !== "none") {
      try { await revalidatePosts(); }
      catch { console.warn("[reports] Post revalidation failed after commit."); }
    }
    return dto(row);
  }

  async function remove(id) {
    if (!validId(id)) throw invalid("id");
    const row = await reports.findOneAndUpdate(
      { _id: id, status: { $in: ["resolved", "rejected"] }, deletedAt: null },
      { $set: { deletedAt: new Date() } },
      { returnDocument: "after" },
    );
    if (!row) {
      if (await reports.exists({ _id: id, deletedAt: null })) throw new AppError(409, "REPORT_PENDING", "Chỉ có thể xóa báo cáo đã xử lý.");
      throw new AppError(404, "NOT_FOUND", "Không tìm thấy báo cáo.");
    }
    return { reportId: id, deleted: true };
  }

  return { list, detail, resolve, remove };
}
