import mongoose from "mongoose";

const schema = new mongoose.Schema({
  postId: { type: mongoose.Schema.Types.ObjectId, required: true, ref: "Post" },
  ownerId: { type: mongoose.Schema.Types.ObjectId, required: true, ref: "User" },
  requesterId: { type: mongoose.Schema.Types.ObjectId, required: true, ref: "User" },
  lastMessageId: { type: mongoose.Schema.Types.ObjectId, ref: "Message", default: null },
  lastMessageAt: { type: Date, default: null },
}, { timestamps: true, collection: "conversations" });

schema.index({ postId: 1, ownerId: 1, requesterId: 1 }, { unique: true });
schema.index({ ownerId: 1, lastMessageAt: -1 });
schema.index({ requesterId: 1, lastMessageAt: -1 });

export const Conversation = mongoose.models.Conversation ?? mongoose.model("Conversation", schema);
