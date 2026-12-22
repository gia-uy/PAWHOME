import mongoose from "mongoose";

export const REPORT_REASONS = ["misleading", "scam", "inappropriate", "animal_abuse", "spam", "commercial", "other"];

const schema = new mongoose.Schema({
  reporterId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  postId: { type: mongoose.Schema.Types.ObjectId, ref: "Post", required: true },
  reason: { type: String, enum: REPORT_REASONS, required: true },
  description: { type: String, default: null, maxlength: 500 },
  status: { type: String, enum: ["pending", "resolved", "rejected"], default: "pending" },
  resolutionNote: { type: String, default: null },
  resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  resolvedAt: { type: Date, default: null },
  deletedAt: { type: Date, default: null },
}, { timestamps: true, collection: "reports" });

schema.index({ reporterId: 1, postId: 1 }, { unique: true, partialFilterExpression: { status: "pending", deletedAt: null } });
schema.index({ reporterId: 1, createdAt: -1, _id: -1 });

export const Report = mongoose.models.Report ?? mongoose.model("Report", schema);
