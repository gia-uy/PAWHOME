import mongoose from "mongoose";

import Post from "../models/Post.js";

import {
  getOppositePostType,
  rankPetMatches,
} from "./post-matching.helpers.js";

import {
  publicVisibilityFilter,
  publicPostJoinStages,
  toPublicPostDto,
} from "./post-read.helpers.js";

// Chỉ lấy dữ liệu cần thiết để tính điểm
const MATCH_FIELDS = [
  "_id",
  "type",
  "species",
  "customSpecies",
  "colors",
  "city",
  "area",
  "eventDate",
  "status",
  "isHidden",
  "deletedAt",
  "createdAt",
].join(" ");

export function createPostMatchingService({
  PostModel = Post,
} = {}) {
  async function getPublicPostMatches(postId) {
    if (PostModel.db.readyState !== 1) {
      throw new Error(
        "MongoDB connection is not ready"
      );
    }

    const id = new mongoose.Types.ObjectId(postId);

    // Bài nguồn phải tồn tại và còn công khai
    const source = await PostModel.findOne({
      ...publicVisibilityFilter(),
      _id: id,
    })
      .select(MATCH_FIELDS)
      .lean()
      .exec();

    if (!source) {
      return null;
    }

    const oppositeType = getOppositePostType(
      source.type
    );

    // Adoption không áp dụng Matching
    if (!oppositeType) {
      return { items: [] };
    }

    // Chỉ truy vấn ứng viên đủ điều kiện cơ bản
    const candidateFilter = {
      ...publicVisibilityFilter(),
      _id: { $ne: source._id },
      type: oppositeType,
      species: source.species,
      status: "active",
    };

    const candidates = await PostModel
      .find(candidateFilter)
      .select(MATCH_FIELDS)
      .lean()
      .exec();

    // Tính điểm trước khi giới hạn kết quả
    const ranked = rankPetMatches(
      source,
      candidates
    );

    if (!ranked.length) {
      return { items: [] };
    }

    const selectedIds = ranked.map(
      (item) => item.post._id
    );

    // Chỉ join dữ liệu đầy đủ của các bài được chọn
    // Kiểm tra lại visibility và status khi truy vấn
    const rows = await PostModel.aggregate([
      {
        $match: {
          ...candidateFilter,
          _id: {
            $in: selectedIds,
          },
        },
      },

      ...publicPostJoinStages(),
    ]).exec();

    // Tính lại điểm và thứ tự từ dữ liệu mới lấy
    // Vì MongoDB không bảo đảm thứ tự theo $in
    const finalMatches = rankPetMatches(
      source,
      rows
    );

    return {
      items: finalMatches.map((item) => ({
        post: toPublicPostDto(item.post),
        matchScore: item.matchScore,
      })),
    };
  }

  return {
    getPublicPostMatches,
  };
}

export const {
  getPublicPostMatches,
} = createPostMatchingService();