import mongoose from "mongoose";
import Post from "../models/Post.js";

import {
  buildPublicPostFilter,
  publicVisibilityFilter,
  publicPostSort,
  publicPostJoinStages,
  toPublicPostDto,
} from "./post-read.helpers.js";

export function createPublicPostService({
  PostModel = Post,
} = {}) {

  // Kiểm tra trạng thái kết nối MongoDB
  function ensureConnected() {
    if (PostModel.db.readyState !== 1) {
      throw new Error("MongoDB connection is not ready");
    }
  }

  // Lấy danh sách bài đăng công khai
  async function listPublicPosts(query) {
    ensureConnected();

    const {
      page = 1,
      limit = 12,
      sort = "newest",
    } = query;

    const filter = buildPublicPostFilter(query);

    const total = await PostModel
      .countDocuments(filter)
      .exec();

    const totalPages = Math.ceil(total / limit);

    // Trang yêu cầu vượt quá số trang hiện có
    if (page > totalPages) {
      return {
        items: [],
        page,
        limit,
        total,
        totalPages,
      };
    }

    const rows = await PostModel.aggregate([
      { $match: filter },
      { $sort: publicPostSort(sort) },
      { $skip: (page - 1) * limit },
      { $limit: limit },

      ...publicPostJoinStages(),
    ]).exec();

    return {
      items: rows.map(toPublicPostDto),
      page,
      limit,
      total,
      totalPages,
    };
  }

  // Lấy chi tiết bài đăng công khai
  async function getPublicPostById(id) {
    ensureConnected();

    const rows = await PostModel.aggregate([
      {
        $match: {
          ...publicVisibilityFilter(),
          _id: new mongoose.Types.ObjectId(id),
        },
      },
      { $limit: 1 },

      ...publicPostJoinStages(),
    ]).exec();

    return rows.length
      ? toPublicPostDto(rows[0])
      : null;
  }

  return {
    listPublicPosts,
    getPublicPostById,
  };
}

export const {
  listPublicPosts,
  getPublicPostById,
} = createPublicPostService();