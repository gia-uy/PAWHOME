/**
 * PawHome - Post Model
 * Contract v1.4, TV1-03 (Uy).
 * Request-level validation and reference/ownership checks belong to validators
 * and services. This model does not connect to MongoDB on its own.
 */
import mongoose from "mongoose";
import { readFileSync } from "node:fs";

const { Schema } = mongoose;

export const POST_TYPES = ["lost", "found", "adoption"];
export const POST_SPECIES = ["dog", "cat", "bird", "rabbit", "hamster", "other"];
export const POST_GENDERS = ["male", "female", "unknown"];
export const POST_COLORS = [
  "white", "black", "yellow", "brown", "gray", "orange", "cream", "other",
];
export const POST_STATUSES = ["active", "completed"];

const locations = JSON.parse(
  readFileSync(new URL("../../../shared/locations.json", import.meta.url), "utf8")
    .replace(/^\uFEFF/, ""),
);

const wardsByCity = new Map(
  locations.provinces.map(({ code, wards }) => [
    code,
    new Set(wards.map((ward) => ward.code)),
  ]),
);

function optionalText(maxlength) {
  return {
    type: String,
    default: null,
    trim: true,
    maxlength,
    set(value) {
      return typeof value === "string" && value.trim() === "" ? null : value;
    },
  };
}

const postSchema = new Schema(
  {
    authorId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },
    type: {
      type: String,
      enum: POST_TYPES,
      required: true,
      immutable: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 5,
      maxlength: 100,
    },
    petName: optionalText(80),
    species: {
      type: String,
      enum: POST_SPECIES,
      required: true,
    },
    customSpecies: {
      ...optionalText(80),
      minlength: 2,
    },
    breed: optionalText(80),
    gender: {
      type: String,
      enum: POST_GENDERS,
      required: true,
      default: "unknown",
    },
    ageMonths: {
      type: Number,
      default: null,
      min: 0,
      validate: {
        validator: (value) => value === null || Number.isInteger(value),
        message: "ageMonths phải là số nguyên không âm hoặc null.",
      },
    },
    colors: {
      type: [{ type: String, enum: POST_COLORS }],
      required: true,
      validate: {
        validator: (values) =>
          Array.isArray(values) &&
          values.length >= 1 &&
          values.length <= 8 &&
          new Set(values).size === values.length &&
          values.every((value) => POST_COLORS.includes(value)),
        message: "colors phải gồm 1–8 mã màu hợp lệ, không trùng lặp.",
      },
    },
    characteristics: optionalText(500),
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 2000,
    },
    city: {
      type: String,
      required: true,
      match: /^\d{2}$/,
    },
    area: {
      type: String,
      required: true,
      match: /^\d{5}$/,
    },
    eventDate: {
      type: Date,
      default: null,
    },
    healthCondition: optionalText(500),
    adoptionCondition: optionalText(500),
    imageIds: {
      type: [{ type: Schema.Types.ObjectId, ref: "Upload" }],
      required: true,
      validate: {
        validator: (values) =>
          Array.isArray(values) &&
          values.length >= 1 &&
          values.length <= 5 &&
          values.every((id) => id != null) &&
          new Set(values.map(String)).size === values.length,
        message: "imageIds phải gồm 1–5 ObjectId khác nhau.",
      },
    },
    status: {
      type: String,
      enum: POST_STATUSES,
      required: true,
      default: "active",
    },
    isHidden: {
      type: Boolean,
      required: true,
      default: false,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
  },
  { collection: "posts", timestamps: true },
);

// Cross-field constraints from the v1.4 schema and validation contract.
postSchema.pre("validate", function () {
  const isLostOrFound = this.type === "lost" || this.type === "found";

  if (this.species === "other" && !this.customSpecies) {
    this.invalidate("customSpecies", "Bắt buộc khi species là other.");
  } else if (this.species !== "other" && this.customSpecies != null) {
    this.invalidate("customSpecies", "Phải là null khi species khác other.");
  }

  if (!wardsByCity.has(this.city)) {
    this.invalidate("city", "Mã tỉnh/thành không hợp lệ.");
  } else if (!wardsByCity.get(this.city).has(this.area)) {
    this.invalidate("area", "Mã xã/phường/đặc khu không thuộc tỉnh/thành đã chọn.");
  }

  if (isLostOrFound) {
    if (!this.characteristics) {
      this.invalidate("characteristics", "Bắt buộc với bài lost/found.");
    }

    if (!this.eventDate) {
      this.invalidate("eventDate", "Bắt buộc với bài lost/found.");
    } else if (this.eventDate instanceof Date && !Number.isNaN(this.eventDate.getTime())) {
      const utcDate = this.eventDate.toISOString();
      // Viet Nam uses UTC+07:00. Date-only fields are stored at 00:00 UTC.
      const todayVN = new Date(Date.now() + 7 * 60 * 60 * 1000)
        .toISOString()
        .slice(0, 10);
      if (!utcDate.endsWith("T00:00:00.000Z")) {
        this.invalidate("eventDate", "Phải lưu ngày tại 00:00 UTC.");
      } else if (utcDate.slice(0, 10) > todayVN) {
        this.invalidate("eventDate", "Không được sau ngày hiện tại ở Việt Nam.");
      }
    }
  }

  if (this.type === "adoption") {
    if (this.eventDate != null) {
      this.invalidate("eventDate", "Phải là null với bài adoption.");
    }
    if (!this.healthCondition) {
      this.invalidate("healthCondition", "Bắt buộc với bài adoption.");
    }
  } else if (this.adoptionCondition != null) {
    this.invalidate("adoptionCondition", "Phải là null nếu không phải adoption.");
  }
});

// Initial indexes for public lists, filters and owner lists.
postSchema.index({ type: 1, status: 1, isHidden: 1, deletedAt: 1, createdAt: -1, _id: -1 });
postSchema.index({ species: 1, city: 1, area: 1 });
postSchema.index({ authorId: 1, deletedAt: 1, createdAt: -1 });

const Post = mongoose.models.Post || mongoose.model("Post", postSchema);

export default Post;
