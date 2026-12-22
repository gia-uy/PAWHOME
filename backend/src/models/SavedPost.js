/**
 * PawHome - SavedPost Model
 * Contract v1.4, TV1-09 (Uy).
 * Authorization and post visibility checks belong to the service.
 */
import mongoose from "mongoose";

const { Schema } = mongoose;

const savedPostSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },
    postId: {
      type: Schema.Types.ObjectId,
      ref: "Post",
      required: true,
      immutable: true,
    },
  },
  {
    collection: "savedposts",
    timestamps: {
      createdAt: true,
      updatedAt: false,
    },
  },
);

// One saved link per user and post, even for concurrent save requests.
savedPostSchema.index(
  { userId: 1, postId: 1 },
  { unique: true },
);

// Stable newest-first pagination within one user's private list.
savedPostSchema.index({
  userId: 1,
  createdAt: -1,
  _id: -1,
});

const SavedPost =
  mongoose.models.SavedPost ||
  mongoose.model("SavedPost", savedPostSchema);

export default SavedPost;
