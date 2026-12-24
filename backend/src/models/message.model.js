import mongoose from "mongoose";

const schema = new mongoose.Schema({
  conversationId: { type: mongoose.Schema.Types.ObjectId, required: true, ref: "Conversation" },
  senderId: { type: mongoose.Schema.Types.ObjectId, required: true, ref: "User" },
  type: { type: String, required: true, enum: ["text", "image"] },
  content: { type: String, default: null },
  imageId: { type: mongoose.Schema.Types.ObjectId, ref: "Upload", default: null },
  clientMessageId: { type: String, required: true },
  readAt: { type: Date, default: null },
  createdAt: { type: Date, default: Date.now },
}, { collection: "messages" });

schema.index({ conversationId: 1, senderId: 1, clientMessageId: 1 }, { unique: true });
schema.index({ conversationId: 1, createdAt: -1, _id: -1 });
schema.index({ conversationId: 1, senderId: 1, readAt: 1 });

export const Message = mongoose.models.Message ?? mongoose.model("Message", schema);
