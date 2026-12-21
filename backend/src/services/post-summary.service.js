import mongoose from "mongoose";
import Post from "../models/Post.js";

export function createPostSummaryService({
  PostModel = Post,
} = {}) {
  async function getPostSummary(
    postId,
    { session } = {}
  ) {
    const value =
      postId instanceof mongoose.Types.ObjectId
        ? postId.toHexString()
        : postId;

    if (
      typeof value !== "string" ||
      !/^[0-9a-fA-F]{24}$/.test(value)
    ) {
      return null;
    }

    if (PostModel.db.readyState !== 1) {
      throw new Error(
        "MongoDB connection is not ready"
      );
    }

    const id = new mongoose.Types.ObjectId(value);

    const query = PostModel.aggregate([
      {
        $match: {
          _id: id,
        },
      },

      { $limit: 1 },

      // Lấy ảnh bìa đầu tiên của bài đăng
      {
        $lookup: {
          from: "uploads",

          let: {
            coverId: {
              $arrayElemAt: [
                { $ifNull: ["$imageIds", []] },
                0,
              ],
            },

            authorId: "$authorId",
          },

          pipeline: [
            {
              $match: {
                purpose: "post",
                status: "attached",
                url: {
                  $type: "string",
                  $ne: "",
                },

                $expr: {
                  $and: [
                    {
                      $eq: [
                        "$_id",
                        "$$coverId",
                      ],
                    },

                    {
                      $eq: [
                        "$uploadedBy",
                        "$$authorId",
                      ],
                    },
                  ],
                },
              },
            },

            {
              $project: {
                _id: 1,
                url: 1,
              },
            },
          ],

          as: "_cover",
        },
      },

      {
        $project: {
          _id: 1,
          authorId: 1,
          type: 1,
          title: 1,
          status: 1,
          isHidden: 1,
          deletedAt: 1,
          _cover: 1,
        },
      },
    ]);

    if (session != null) {
      query.session(session);
    }

    const rows = await query.exec();

    if (!rows.length) {
      return null;
    }

    const row = rows[0];
    const coverUrl = row._cover?.[0]?.url;

    return {
      _id: String(row._id),
      authorId: String(row.authorId),
      type: row.type,
      title: row.title,

      coverUrl:
        typeof coverUrl === "string" &&
        coverUrl.trim()
          ? coverUrl
          : null,

      status: row.status,
      isHidden: row.isHidden === true,

      deletedAt:
        row.deletedAt == null
          ? null
          : new Date(row.deletedAt).toISOString(),
    };
  }

  return {
    getPostSummary,
  };
}

export const {
  getPostSummary,
} = createPostSummaryService();
