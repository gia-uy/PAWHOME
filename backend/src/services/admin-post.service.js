import mongoose from "mongoose";
import Post from "../models/Post.js";

import {
  setPostVisibility,
  deletePostByAdmin,
} from "./post.service.js";

import { revalidatePosts } from "./post-revalidation.service.js";

import {
  buildPublicPostFilter,
  publicPostSort,
  publicPostJoinStages,
  toPublicPostDto,
} from "./post-read.helpers.js";

// TV1-12: Bộ lọc dành riêng cho Admin.
export function buildAdminPostFilter(query = {}) {
  const filter = buildPublicPostFilter({
    keyword: query.keyword,
    type: query.type,
    status: query.status ?? "all",
  });

  // Admin được xem bài ẩn, nhưng không lấy bài đã xóa.
  delete filter.isHidden;

  if (query.visibility === "visible") {
    filter.isHidden = false;
  }

  if (query.visibility === "hidden") {
    filter.isHidden = true;
  }

  return filter;
}

// Tái sử dụng DTO Posts, bổ sung trạng thái quản trị.
function toAdminPostDto(row) {
  return {
    ...toPublicPostDto(row),
    isHidden: row.isHidden === true,
    deletedAt: row.deletedAt == null
      ? null
      : new Date(row.deletedAt).toISOString(),
  };
}

export function createAdminPostReadService({
  PostModel = Post,
} = {}) {
  function ensureConnected() {
    if (PostModel.db.readyState !== 1) {
      throw new Error("MongoDB connection is not ready");
    }
  }

  // GET /api/admin/posts
  async function listAdminPosts(query = {}) {
    ensureConnected();

    const page = query.page ?? 1;
    const limit = query.limit ?? 12;

    const rows = await PostModel.aggregate([
      {
        $match: buildAdminPostFilter(query),
      },
      {
        $facet: {
          items: [
            { $sort: publicPostSort("newest") },
            { $skip: (page - 1) * limit },
            { $limit: limit },
            ...publicPostJoinStages(),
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
      items: (result?.items ?? []).map(toAdminPostDto),
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    };
  }

  // Dùng để trả AdminPost DTO sau khi cập nhật visibility.
  async function getAdminPostById(postId, { session } = {}) {
    ensureConnected();

    if (
      typeof postId !== "string" ||
      !/^[a-fA-F0-9]{24}$/.test(postId)
    ) {
      return null;
    }

    const query = PostModel.aggregate([
      {
        $match: {
          _id: new mongoose.Types.ObjectId(postId),
          deletedAt: null,
        },
      },
      { $limit: 1 },
      ...publicPostJoinStages(),
    ]);

    if (session != null) {
      query.session(session);
    }

    const rows = await query.exec();

    return rows.length
      ? toAdminPostDto(rows[0])
      : null;
  }

  return {
    listAdminPosts,
    getAdminPostById,
  };
}

export const {
  listAdminPosts,
  getAdminPostById,
} = createAdminPostReadService();

// TV1-12: Service dành cho Admin Posts HTTP API.
export function createAdminPostApiService({
  readService = createAdminPostReadService(),
  setVisibility = setPostVisibility,
  removePost = deletePostByAdmin,
  runTransaction = (work) => Post.db.transaction(work),
  revalidate = revalidatePosts,
} = {}) {
  async function updateVisibility({
    postId,
    isHidden,
    actorId,
  }) {
    const dto = await runTransaction(async (session) => {
      await setVisibility({
        postId,
        isHidden,
        actorId,
        session,
      });

      // Đọc AdminPost DTO trong cùng transaction.
      const post = await readService.getAdminPostById(
        postId,
        { session }
      );

      if (!post) {
        throw new Error("Cannot load admin post");
      }

      return post;
    });

    // Chỉ revalidation khi transaction đã commit.
    try {
      await revalidate();
    } catch {
      console.warn("[posts] Admin revalidation failed.");
    }

    return dto;
  }

  async function deletePost({ postId, actorId }) {
    const summary = await removePost({
      postId,
      actorId,
    });

    return {
      postId: summary._id,
      deleted: true,
    };
  }

  return {
    listAdminPosts: readService.listAdminPosts,
    updateVisibility,
    deletePost,
  };
}