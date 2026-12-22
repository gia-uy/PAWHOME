/**
 * PawHome - SavedPost Service
 * Contract v1.4, TV1-09 (Uy).
 * Saved links are private and never modify the source Post.
 */
import mongoose from "mongoose";

import SavedPost from "../models/SavedPost.js";
import Post from "../models/Post.js";

import {
  validateSavedPostId,
  validateSavedPostListQuery,
  validateSavedPostMutationBody,
} from "../validators/saved-post.validator.js";

import {
  publicVisibilityFilter,
  publicPostJoinStages,
  toPublicPostDto,
} from "./post-read.helpers.js";

const OBJECT_ID = /^[0-9a-fA-F]{24}$/;

export function createSavedPostService({
  SavedPostModel = SavedPost,
  PostModel = Post,
  AppError,
} = {}) {
  if (typeof AppError !== "function") {
    throw new TypeError("AppError is required.");
  }

  function requireUserId(userId) {
    if (typeof userId !== "string" || !OBJECT_ID.test(userId)) {
      throw new AppError(
        401,
        "UNAUTHORIZED",
        "Vui lòng đăng nhập.",
      );
    }

    return new mongoose.Types.ObjectId(userId);
  }

  function ensureConnected() {
    if (
      SavedPostModel.db.readyState !== 1 ||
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

  function readPostId(id) {
    const { postId } = requireValid(validateSavedPostId(id));
    return new mongoose.Types.ObjectId(postId);
  }

  async function requirePublicPost(postId) {
    const exists = await PostModel.exists({
      _id: postId,
      ...publicVisibilityFilter(),
    }).exec();

    if (!exists) {
      throw new AppError(
        404,
        "NOT_FOUND",
        "Không tìm thấy bài đăng.",
      );
    }
  }

  function savedStatus(postId, isSaved) {
    return { postId: String(postId), isSaved };
  }

  // GET /api/saved-posts
  async function listSavedPosts(userId, query = {}) {
    const ownerId = requireUserId(userId);
    const { page, limit } = requireValid(
      validateSavedPostListQuery(query),
    );
    ensureConnected();

    const rows = await SavedPostModel.aggregate([
      { $match: { userId: ownerId } },
      {
        $lookup: {
          from: "posts",
          let: { postId: "$postId" },
          pipeline: [
            {
              $match: {
                ...publicVisibilityFilter(),
                $expr: { $eq: ["$_id", "$$postId"] },
              },
            },
          ],
          as: "_post",
        },
      },
      // Drop hidden, deleted or missing posts before counting/paging.
      { $unwind: "$_post" },
      {
        $facet: {
          items: [
            { $sort: { createdAt: -1, _id: -1 } },
            { $skip: (page - 1) * limit },
            { $limit: limit },
            // Keep saved-link metadata while reusing the Public Post joins.
            {
              $replaceRoot: {
                newRoot: {
                  $mergeObjects: [
                    "$_post",
                    {
                      _savedId: "$_id",
                      _savedCreatedAt: "$createdAt",
                    },
                  ],
                },
              },
            },
            ...publicPostJoinStages(),
          ],
          totals: [{ $count: "total" }],
        },
      },
    ]).exec();

    const result = rows[0];
    const total = result?.totals?.[0]?.total ?? 0;

    return {
      items: (result?.items ?? []).map((row) => ({
        _id: String(row._savedId),
        post: toPublicPostDto(row),
        createdAt: new Date(row._savedCreatedAt).toISOString(),
      })),
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    };
  }

  // GET /api/saved-posts/:postId
  async function getSavedPostStatus(userId, id) {
    const ownerId = requireUserId(userId);
    const postId = readPostId(id);
    ensureConnected();

    // Only expose status for posts that are currently public.
    await requirePublicPost(postId);

    const exists = await SavedPostModel.exists({
      userId: ownerId,
      postId,
    }).exec();

    return savedStatus(postId, Boolean(exists));
  }

  // POST /api/saved-posts/:postId
  async function savePost(userId, id, body) {
    const ownerId = requireUserId(userId);
    const postId = readPostId(id);
    requireValid(validateSavedPostMutationBody(body));
    ensureConnected();

    await requirePublicPost(postId);

    const key = { userId: ownerId, postId };
    let created;

    try {
      // Atomic upsert + unique compound index prevents duplicate links.
      // Existing records are not updated; createdAt stays unchanged.
      const write = await SavedPostModel.updateOne(
        key,
        { $setOnInsert: key },
        { upsert: true },
      ).exec();

      if (
        !write.acknowledged ||
        (write.upsertedCount !== 1 && write.matchedCount !== 1)
      ) {
        throw new Error("Cannot confirm the saved post link");
      }

      created = write.upsertedCount === 1;
    } catch (error) {
      // A concurrent upsert can lose the unique-index race.
      // Only treat it as success after verifying this exact owned link.
      if (
        error?.code !== 11000 ||
        !(await SavedPostModel.exists(key).exec())
      ) {
        throw error;
      }

      created = false;
    }

    // created is internal metadata for HTTP 201/200.
    return { data: savedStatus(postId, true), created };
  }

  // DELETE /api/saved-posts/:postId
  async function unsavePost(userId, id, body) {
    const ownerId = requireUserId(userId);
    const postId = readPostId(id);
    requireValid(validateSavedPostMutationBody(body));
    ensureConnected();

    // Allow cleanup of a saved link even if its post is no longer public.
    // Absence is success as well; never delete the Post itself.
    const write = await SavedPostModel.deleteOne({
      userId: ownerId,
      postId,
    }).exec();

    if (!write.acknowledged) {
      throw new Error("Cannot confirm unsave operation");
    }

    return savedStatus(postId, false);
  }

  return {
    listSavedPosts,
    getSavedPostStatus,
    savePost,
    unsavePost,
  };
}
