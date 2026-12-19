
/**
 * PawHome - Comment Model
 * Contract v1.4, TV1-08 (Uy).
 * Reference, ownership and thread checks belong to services.
 */
import mongoose from "mongoose";

const { Schema } = mongoose;

const commentSchema = new Schema(
  {
    postId: {
      type: Schema.Types.ObjectId,
      ref: "Post",
      required: true,
      immutable: true,
    },
    authorId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },
    content: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 500,
    },
    parentId: {
      type: Schema.Types.ObjectId,
      ref: "Comment",
      default: null,
      immutable: true,
    },
    replyToUserId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
      immutable: true,
    },
  },
  {
    collection: "comments",
    timestamps: true,
  },
);

commentSchema.pre("validate", function () {
  if (this.parentId == null && this.replyToUserId != null) {
    this.invalidate(
      "replyToUserId",
      "Bình luận gốc không được có người nhận trả lời.",
    );
  }

  if (this.parentId != null && this.replyToUserId == null) {
    this.invalidate(
      "replyToUserId",
      "Phải xác định người được trả lời.",
    );
  }
});

// Index for comment threads, pagination and comment counts.


const Comment =
  mongoose.models.Comment ||
  mongoose.model("Comment", commentSchema);

export default Comment;
