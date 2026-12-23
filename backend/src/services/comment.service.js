
/**
 * PawHome - Comment Service
 * Contract v1.4, TV1-08 (Uy).
 */

import mongoose from "mongoose";

import Comment from "../models/Comment.js";
import Post from "../models/Post.js";
import { revalidatePosts } from "./post-revalidation.service.js";
import { User } from "../models/user.model.js";

import {
  validateCommentPostId,
  validateCommentId,
  validateCommentListQuery,
  validateCreateComment,
  validateUpdateComment,
} from "../validators/comment.validator.js";

import {
  publicVisibilityFilter,
} from "./post-read.helpers.js";

import {
  rootReplyCountStages,
  commentUserJoinStages,
  toCommentDto,
} from "./comment-read.helpers.js";

export function createPublicCommentService({
  CommentModel = Comment,
  PostModel = Post,
  AppError,
} = {}) {
  if (typeof AppError !== "function") {
    throw new TypeError("AppError is required.");
  }

  function ensureConnected() {
    if (
      CommentModel.db.readyState !== 1 ||
      PostModel.db.readyState !== 1
    ) {
      throw new Error("MongoDB connection is not ready");
    }
  }

  function requireValid(validation) {
    if (!validation.valid) {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        "Dữ liệu không hợp lệ.",
        validation.errors,
      );
    }

    return validation.data;
  }

  function postNotFound() {
    return new AppError(
      404,
      "NOT_FOUND",
      "Không tìm thấy bài đăng.",
    );
  }

  function commentNotFound() {
    return new AppError(
      404,
      "NOT_FOUND",
      "Không tìm thấy bình luận.",
    );
  }

  async function requirePublicPost(postId) {
    const exists = await PostModel.exists({
      _id: postId,
      ...publicVisibilityFilter(),
    }).exec();

    if (!exists) {
      throw postNotFound();
    }
  }

  // Fetch paginated items and total from the same aggregation.
  async function getPagedComments(
    stages,
    pagination,
    sort,
  ) {
    const { page, limit } = pagination;

    const rows = await CommentModel.aggregate([
      ...stages,
      {
        $facet: {
          items: [
            { $sort: sort },
            { $skip: (page - 1) * limit },
            { $limit: limit },
            ...commentUserJoinStages(),
          ],
          totals: [
            { $count: "total" },
          ],
        },
      },
    ]).exec();

    const result = rows[0];

    const total = result?.totals?.[0]?.total ?? 0;

    return {
      items: (result?.items ?? []).map(toCommentDto),
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    };
  }

  // GET /api/posts/:id/comments
  async function listRootComments(postId, query = {}) {
    ensureConnected();

    const validatedId = requireValid(
      validateCommentPostId(postId),
    );

    const pagination = requireValid(
      validateCommentListQuery(query),
    );

    const id = new mongoose.Types.ObjectId(
      validatedId.postId,
    );

    // Hidden/deleted posts do not expose comments.
    await requirePublicPost(id);

    return getPagedComments(
      [
        {
          $match: {
            postId: id,
            parentId: null,
          },
        },

        ...rootReplyCountStages(),
      ],
      pagination,
      {
        createdAt: -1,
        _id: -1,
      },
    );
  }

  // GET /api/comments/:id/replies
  async function listReplies(commentId, query = {}) {
    ensureConnected();

    const validatedId = requireValid(
      validateCommentId(commentId),
    );

    const pagination = requireValid(
      validateCommentListQuery(query),
    );

    const id = new mongoose.Types.ObjectId(
      validatedId.commentId,
    );

    // Only a root comment can own a reply thread.
    const root = await CommentModel.findOne({
      _id: id,
      parentId: null,
    })
      .select({
        _id: 1,
        postId: 1,
      })
      .lean()
      .exec();

    if (!root) {
      throw commentNotFound();
    }

    await requirePublicPost(root.postId);

    return getPagedComments(
      [
        {
          $match: {
            postId: root.postId,
            parentId: root._id,
          },
        },
      ],
      pagination,
      {
        createdAt: 1,
        _id: 1,
      },
    );
  }

  return {
    listRootComments,
    listReplies,
  };
}


export function createCommentMutationService({
  CommentModel = Comment,
  PostModel = Post,
  UserModel = User,
  AppError,
  revalidate = revalidatePosts,
  runTransaction = (work) =>
    CommentModel.db.transaction(work),
} = {}) {
  if (typeof AppError !== "function") {
    throw new TypeError("AppError is required.");
  }

  function ensureConnected() {
    if (
      CommentModel.db.readyState !== 1 ||
      PostModel.db.readyState !== 1
    ) {
      throw new Error("MongoDB connection is not ready");
    }
  }

  function requireValid(validation) {
    if (!validation.valid) {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        "Dữ liệu không hợp lệ.",
        validation.errors,
      );
    }

    return validation.data;
  }

  function requireAuthorId(authorId) {
    if (
      typeof authorId !== "string" ||
      !/^[0-9a-fA-F]{24}$/.test(authorId)
    ) {
      throw new AppError(
        401,
        "UNAUTHORIZED",
        "Vui lòng đăng nhập.",
      );
    }

    return new mongoose.Types.ObjectId(authorId);
  }

  function invalidReference(field, message) {
    return new AppError(
      400,
      "VALIDATION_ERROR",
      "Dữ liệu không hợp lệ.",
      [{ field, message }],
    );
  }

  async function requirePublicPost(postId, session) {
    const exists = await PostModel.exists({
      _id: postId,
      ...publicVisibilityFilter(),
    })
      .session(session)
      .exec();

    if (!exists) {
      throw new AppError(
        404,
        "NOT_FOUND",
        "Không tìm thấy bài đăng.",
      );
    }
  }

  async function revalidateAfterCommit() {
    try {
      await revalidate();
    } catch {
      console.warn(
        "[comments] Post revalidation failed.",
      );
    }
  }

  // Validate the root and the user being replied to.
  async function requireReplyThread({
    postId,
    parentId,
    replyToUserId,
    session,
  }) {
    const rootId = new mongoose.Types.ObjectId(parentId);
    const targetId = new mongoose.Types.ObjectId(replyToUserId);

    const rootFilter = {
      _id: rootId,
      postId,
      parentId: null,
    };

    const root = await CommentModel.findOne(rootFilter)
      .session(session)
      .exec();

    if (!root) {
      throw invalidReference(
        "parentId",
        "Bình luận gốc không hợp lệ hoặc đã bị xóa.",
      );
    }

    // Target must be the root author or an existing reply author.
    if (String(root.authorId) !== String(targetId)) {
      const targetInThread = await CommentModel.exists({
        postId,
        parentId: rootId,
        authorId: targetId,
      })
        .session(session)
        .exec();

      if (!targetInThread) {
        throw invalidReference(
          "replyToUserId",
          "Người được trả lời không thuộc bình luận này.",
        );
      }
    }

    // Protect against concurrent deletion of the root.
    // Only update the internal Mongoose version key.
    // Do not modify updatedAt or the root content.
    const guard = await CommentModel.updateOne(
      rootFilter,
      {
        $inc: { __v: 1 },
      },
      {
        session,
        timestamps: false,
      },
    ).exec();

    if (guard.matchedCount !== 1) {
      throw invalidReference(
        "parentId",
        "Bình luận gốc không còn khả dụng.",
      );
    }

    return {
      parentId: rootId,
      replyToUserId: targetId,
    };
  }

  // Load the public DTO after a successful write.
  async function getMutationDto(comment, session) {
    const stages = [
      {
        $match: {
          _id: comment._id,
        },
      },
      { $limit: 1 },
    ];

    if (comment.parentId == null) {
      stages.push(...rootReplyCountStages());
    }

    stages.push(...commentUserJoinStages());

    const rows = await CommentModel.aggregate(stages)
      .session(session)
      .exec();

    if (!rows.length) {
      throw new Error("Cannot load saved comment");
    }

    return toCommentDto(rows[0]);
  }

  // Find an existing comment and verify its ownership.
  async function requireOwnedComment(
    commentId,
    ownerId,
    session,
  ) {
    const comment = await CommentModel.findOne({
      _id: commentId,
    })
      .session(session)
      .exec();

    if (!comment) {
      throw new AppError(
        404,
        "NOT_FOUND",
        "Không tìm thấy bình luận.",
      );
    }

    await requirePublicPost(comment.postId, session);

    if (String(comment.authorId) !== String(ownerId)) {
      throw new AppError(
        403,
        "FORBIDDEN",
        "Bạn không có quyền thao tác bình luận này.",
      );
    }

    return comment;
  }

  // POST /api/posts/:id/comments
  async function createComment(authorId, postId, body) {
    ensureConnected();

    const ownerId = requireAuthorId(authorId);

    const validatedId = requireValid(
      validateCommentPostId(postId),
    );

    const data = requireValid(
      validateCreateComment(body),
    );

    const id = new mongoose.Types.ObjectId(
      validatedId.postId,
    );

    const dto = await runTransaction(async (session) => {
      await requirePublicPost(id, session);

      let parentId = null;
      let replyToUserId = null;

      if (data.parentId !== null) {
        const thread = await requireReplyThread({
          postId: id,
          parentId: data.parentId,
          replyToUserId: data.replyToUserId,
          session,
        });

        parentId = thread.parentId;
        replyToUserId = thread.replyToUserId;
      }

      const comment = new CommentModel({
        postId: id,
        authorId: ownerId,
        content: data.content,
        parentId,
        replyToUserId,
      });

      await comment.save({ session });

      return getMutationDto(comment, session);
    });

    // Comment creation changes the public Post commentCount.
    await revalidateAfterCommit();

    return dto;
  }

  // PATCH /api/comments/:id
  async function updateComment(authorId, commentId, body) {
    ensureConnected();

    const ownerId = requireAuthorId(authorId);

    const validatedId = requireValid(
      validateCommentId(commentId),
    );

    const data = requireValid(
      validateUpdateComment(body),
    );

    const id = new mongoose.Types.ObjectId(
      validatedId.commentId,
    );

    return runTransaction(async (session) => {
      const comment = await requireOwnedComment(
        id,
        ownerId,
        session,
      );

      // Avoid false isEdited when the content is unchanged.
      if (comment.content !== data.content) {
        comment.content = data.content;
        await comment.save({ session });
      }

      return getMutationDto(comment, session);
    });
  }

// Shared Hard Delete: dùng chung cho Owner và Admin.
async function hardDeleteComment(comment, ownerId, session) {
  // Xóa root/reply được chọn trước.
  // Reply creation đã có cơ chế cập nhật version root
  // để tránh tạo reply mồ côi khi xóa đồng thời.
  const removed = await CommentModel.deleteOne({
    _id: comment._id,
    postId: comment.postId,
    authorId: ownerId,
    parentId: comment.parentId ?? null,
  })
    .session(session)
    .exec();

  if (removed.deletedCount !== 1) {
    throw new AppError(
      404,
      "NOT_FOUND",
      "Không tìm thấy bình luận."
    );
  }

  let deletedCount = removed.deletedCount;

  // Xóa toàn bộ replies nếu bình luận được chọn là root.
  if (comment.parentId == null) {
    const replies = await CommentModel.deleteMany({
      postId: comment.postId,
      parentId: comment._id,
    })
      .session(session)
      .exec();

    if (
      !Number.isSafeInteger(replies.deletedCount) ||
      replies.deletedCount < 0
    ) {
      throw new Error("Cannot confirm deleted reply count");
    }

    deletedCount += replies.deletedCount;
  }

  return {
    commentId: String(comment._id),
    deleted: true,
    deletedCount,
  };
}

// DELETE /api/comments/:id
async function deleteComment(authorId, commentId) {
  ensureConnected();

  const ownerId = requireAuthorId(authorId);

  const validatedId = requireValid(
    validateCommentId(commentId)
  );

  const id = new mongoose.Types.ObjectId(
    validatedId.commentId
  );

  const data = await runTransaction(async (session) => {
    const comment = await requireOwnedComment(
      id,
      ownerId,
      session
    );

    return hardDeleteComment(
      comment,
      ownerId,
      session
    );
  });

  await revalidateAfterCommit();

  return data;
}

// DELETE /api/admin/comments/:id
async function deleteCommentByAdmin(actorId, commentId) {
  ensureConnected();

  const adminId = requireAuthorId(actorId);

  const validatedId = requireValid(
    validateCommentId(commentId)
  );

  const id = new mongoose.Types.ObjectId(
    validatedId.commentId
  );

  const data = await runTransaction(async (session) => {
    const admin = await UserModel.findOne({
      _id: adminId,
      role: "admin",
      isLocked: false,
      isEmailVerified: true,
      deletedAt: null,
    })
      .select("_id")
      .session(session)
      .exec();

    if (!admin) {
      throw new AppError(
        403,
        "FORBIDDEN",
        "Bạn không có quyền quản trị."
      );
    }

    const comment = await CommentModel.findOne({
      _id: id,
    })
      .session(session)
      .exec();

    if (!comment) {
      throw new AppError(
        404,
        "NOT_FOUND",
        "Không tìm thấy bình luận."
      );
    }

    // Admin đã được kiểm quyền, nên có thể xóa
    // bình luận của người dùng khác.
    return hardDeleteComment(
      comment,
      comment.authorId,
      session
    );
  });

  await revalidateAfterCommit();

  return data;
}

  return {
  createComment,
  updateComment,
  deleteComment,
  deleteCommentByAdmin,
};
}
