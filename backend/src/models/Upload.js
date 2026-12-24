import mongoose from "mongoose";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const uploadSchema = new mongoose.Schema(
  {
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    publicId: {
      type: String,
      required: true,
      trim: true,
    },

    url: {
      type: String,
      default: null,
      trim: true,

      required: function () {
        return this.purpose !== "chat";
      },

      validate: {
        validator: function (value) {
          if (this.purpose === "chat") {
            return value === null;
          }

          return (
            typeof value === "string" &&
            value.length > 0
          );
        },

        message: "URL ảnh không phù hợp với mục đích upload.",
      },
    },

    purpose: {
      type: String,
      enum: ["post", "avatar", "chat"],
      required: true,
    },

    format: {
      type: String,
      enum: ["jpg", "jpeg", "png", "webp"],
      required: true,
    },

    size: {
      type: Number,
      required: true,
      min: 1,
      max: MAX_IMAGE_SIZE,
      validate: Number.isInteger,
    },

    width: {
      type: Number,
      required: true,
      min: 1,
      validate: Number.isInteger,
    },

    height: {
      type: Number,
      required: true,
      min: 1,
      validate: Number.isInteger,
    },

    status: {
      type: String,
      enum: ["pending", "attached", "deleted"],
      default: "pending",
      required: true,
    },
  },
  {
    collection: "uploads",
    timestamps: true,
    versionKey: false,
  }
);

const Upload = mongoose.model("Upload", uploadSchema);

export default Upload;