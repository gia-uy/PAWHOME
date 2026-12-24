import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
  email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254, unique: true },
  passwordHash: { type: String, required: true, select: false },
  avatarId: { type: mongoose.Schema.Types.ObjectId, ref: "Upload", default: null },
  phone: { type: String, default: null },
  bio: { type: String, default: null, maxlength: 300 },
  city: { type: String, default: null, match: /^\d{2}$/ },
  area: { type: String, default: null, match: /^\d{5}$/ },
  role: { type: String, enum: ["user", "admin"], default: "user" },
  isLocked: { type: Boolean, default: false },
  isEmailVerified: { type: Boolean, default: false },
  emailVerifiedAt: { type: Date, default: null },
  deletedAt: { type: Date, default: null },
}, { timestamps: true, collection: "users" });

export const User = mongoose.models.User ?? mongoose.model("User", userSchema);
