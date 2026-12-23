import mongoose from "mongoose";

import Comment from "../models/Comment.js";

import {
  makeKeywordRegex,
  publicPostSort,
} from "./post-read.helpers.js";

import {
  rootReplyCountStages,
  commentUserJoinStages,
  toCommentDto,
} from "./comment-read.helpers.js";

// Bộ lọc bình luận dành cho Admin.
export function buildAdminCommentFilter(query = {}) {
  const filter = {};

  if (query.keyword?.trim()) {
    filter.content = makeKeywordRegex(query.keyword);
  }

  if (query.postId) {
    filter.postId = new mongoose.Types.ObjectId(
      query.postId
    );
  }

  if (query.authorId) {
    filter.authorId = new mongoose.Types.ObjectId(
      query.authorId
    );
  }

  return filter;
}

export function createAdminCommentReadService({
  CommentModel = Comment,
} = {}) {
  async function listAdminComments(query = {}) {
    if (CommentModel.db.readyState !== 1) {
      throw new Error("MongoDB connection is not ready");
    }

    const page = query.page ?? 1;
    const limit = query.limit ?? 12;

    const rows = await CommentModel.aggregate([
      {
        $match: buildAdminCommentFilter(query),
      },
      {
        $facet: {
          items: [
            { $sort: publicPostSort("newest") },
            { $skip: (page - 1) * limit },
            { $limit: limit },

            ...rootReplyCountStages(),
            ...commentUserJoinStages(),
          ],

          metadata: [
            { $count: "total" },
          ],
        },
      },
    ]).exec();

    const result = rows[0];
    const total = result?.metadata?.[0]?.total ?? 0;

    return {
      items: (result?.items ?? []).map(toCommentDto),
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    };
  }

  return {
    listAdminComments,
  };
}

export const {
  listAdminComments,
} = createAdminCommentReadService();