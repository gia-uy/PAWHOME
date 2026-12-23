/**
 * PawHome - Admin Content Mock Service
 * Contract v1.4, TV1-12 (Uy).
 *
 * Chỉ sử dụng trong development/test.
 */

import {
  getMockOwnerPosts,
  mockPostAuthors,
  mockPostRecords,
} from "@/mocks/posts.mock";

import {
  createMockCommentRecords,
  getMockCommentCount,
  type MockCommentRecord,
} from "@/mocks/comments.mock";

import type {
  AdminContentService,
  AdminPostDto,
} from "@/types/adminContent";

import type {
  ApiFailure,
  ApiResponse,
  Paged,
} from "@/types/post";

import type {
  CommentDto,
} from "@/types/comment";

export interface AdminMockScenario {
  role: "guest" | "user" | "admin";
  failure: "none" | "list" | "mutation";
}

const OBJECT_ID = /^[0-9a-fA-F]{24}$/;

function success<T>(
  data: T,
  message = "Thành công."
): ApiResponse<T> {
  return {
    success: true,
    data,
    message,
  };
}

function failure(
  code: string,
  message: string
): ApiFailure {
  return {
    success: false,
    data: null,
    code,
    message,
    errors: [],
  };
}

function normalizeKeyword(value: string) {
  return value
    .trim()
    .toLocaleLowerCase("vi-VN")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/đ/g, "d");
}

function newestFirst<
  T extends {
    _id: string;
    createdAt: string;
  },
>(items: T[]): T[] {
  return [...items].sort(
    (a, b) =>
      b.createdAt.localeCompare(a.createdAt) ||
      b._id.localeCompare(a._id)
  );
}

function paginate<T>(
  items: T[],
  page: number,
  limit: number
): Paged<T> {
  const start = (page - 1) * limit;

  return {
    items: structuredClone(
      items.slice(start, start + limit)
    ),
    page,
    limit,
    total: items.length,
    totalPages: Math.ceil(items.length / limit),
  };
}

function validPagination(
  page: number,
  limit: number
) {
  return (
    Number.isSafeInteger(page) &&
    page >= 1 &&
    Number.isInteger(limit) &&
    limit >= 1 &&
    limit <= 50 &&
    Number.isSafeInteger((page - 1) * limit)
  );
}

export function createAdminContentMockService(
  initialScenario: AdminMockScenario = {
    role: "admin",
    failure: "none",
  }
) {
  // Không cho phép sử dụng Mock ở production.
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "Admin Content Mock is disabled in production."
    );
  }

  let scenario = { ...initialScenario };

  // Mỗi service có một bản sao dữ liệu riêng.
  const posts: AdminPostDto[] =
    mockPostAuthors.flatMap((author) =>
      getMockOwnerPosts(author._id).map((post) => ({
        ...post,

        // Không dùng ảnh thỏ minh họa sai loài
        // cho fixture kỹ thuật đang ẩn.
        images:
          post.isHidden && post.species === "other"
            ? []
            : post.images,
      }))
    );

  const deletedPostIds = new Set(
    mockPostRecords
      .filter((post) => post.deletedAt !== null)
      .map((post) => post._id)
  );

  let comments = createMockCommentRecords();

  function setScenario(
    next: AdminMockScenario
  ) {
    scenario = { ...next };
  }

  function guard(
    operation: "list" | "mutation"
  ): ApiFailure | null {
    if (scenario.role === "guest") {
      return failure(
        "UNAUTHORIZED",
        "Vui lòng đăng nhập."
      );
    }

    if (scenario.role !== "admin") {
      return failure(
        "FORBIDDEN",
        "Bạn không có quyền truy cập."
      );
    }

    if (scenario.failure === operation) {
      return failure(
        "INTERNAL_ERROR",
        "Lỗi kiểm thử. Vui lòng thử lại."
      );
    }

    return null;
  }

  function toAdminPost(
    post: AdminPostDto
  ): AdminPostDto {
    return {
      ...post,
      commentCount: getMockCommentCount(
        post._id,
        comments
      ),
    };
  }

  function toCommentDto(
    record: MockCommentRecord
  ): CommentDto {
    const author = mockPostAuthors.find(
      (user) => user._id === record.authorId
    );

    if (!author) {
      throw new Error(
        "Missing mock comment author."
      );
    }

    const replyToUser = mockPostAuthors.find(
      (user) => user._id === record.replyToUserId
    );

    const replyCount = record.parentId === null
      ? comments.filter(
          (item) =>
            item.postId === record.postId &&
            item.parentId === record._id
        ).length
      : 0;

    return {
      ...record,
      author: { ...author },
      replyToUser: replyToUser
        ? { ...replyToUser }
        : null,
      replyCount,
      isEdited:
        record.updatedAt !== record.createdAt,
    };
  }

  const service: AdminContentService = {
    // GET /api/admin/posts
    async listPosts(query = {}, signal) {
      const denied = guard("list");

      if (denied) return denied;

      if (signal?.aborted) {
        return failure(
          "NETWORK_ERROR",
          "Yêu cầu đã bị hủy."
        );
      }

      const page = query.page ?? 1;
      const limit = query.limit ?? 12;
      const status = query.status ?? "all";
      const visibility =
        query.visibility ?? "all";

      if (
        !validPagination(page, limit) ||
        !["all", "active", "completed"]
          .includes(status) ||
        !["all", "visible", "hidden"]
          .includes(visibility) ||
        (
          query.type !== undefined &&
          !["lost", "found", "adoption"]
            .includes(query.type)
        ) ||
        (query.keyword?.trim().length ?? 0) > 100
      ) {
        return failure(
          "VALIDATION_ERROR",
          "Bộ lọc bài đăng không hợp lệ."
        );
      }

      const keyword = normalizeKeyword(
        query.keyword ?? ""
      );

      const items = posts
        .filter((post) => {
          if (post.deletedAt !== null) {
            return false;
          }

          if (
            query.type &&
            post.type !== query.type
          ) {
            return false;
          }

          if (
            status !== "all" &&
            post.status !== status
          ) {
            return false;
          }

          if (
            visibility === "visible" &&
            post.isHidden
          ) {
            return false;
          }

          if (
            visibility === "hidden" &&
            !post.isHidden
          ) {
            return false;
          }

          if (keyword) {
            const text = [
              post.title,
              post.petName,
              post.breed,
              post.description,
              post.characteristics,
              post.customSpecies,
            ].filter(Boolean).join(" ");

            if (
              !normalizeKeyword(text)
                .includes(keyword)
            ) {
              return false;
            }
          }

          return true;
        })
        .map(toAdminPost);

      return success(
        paginate(
          newestFirst(items),
          page,
          limit
        )
      );
    },

    // PATCH /api/admin/posts/:id/visibility
    async updatePostVisibility(
      postId,
      payload
    ) {
      const denied = guard("mutation");

      if (denied) return denied;

      if (
        !OBJECT_ID.test(postId) ||
        typeof payload.isHidden !== "boolean"
      ) {
        return failure(
          "VALIDATION_ERROR",
          "Dữ liệu không hợp lệ."
        );
      }

      const id = postId.toLowerCase();

      const post = posts.find(
        (item) =>
          item._id === id &&
          item.deletedAt === null
      );

      if (!post) {
        return failure(
          "NOT_FOUND",
          "Không tìm thấy bài đăng."
        );
      }

      if (post.isHidden !== payload.isHidden) {
        post.isHidden = payload.isHidden;
        post.updatedAt = new Date().toISOString();
      }

      return success(
        structuredClone(toAdminPost(post))
      );
    },

    // DELETE /api/admin/posts/:id
    async deletePost(postId) {
      const denied = guard("mutation");

      if (denied) return denied;

      if (!OBJECT_ID.test(postId)) {
        return failure(
          "VALIDATION_ERROR",
          "ID bài đăng không hợp lệ."
        );
      }

      const id = postId.toLowerCase();

      if (deletedPostIds.has(id)) {
        return success({
          postId: id,
          deleted: true,
        });
      }

      const post = posts.find(
        (item) => item._id === id
      );

      if (!post) {
        return failure(
          "NOT_FOUND",
          "Không tìm thấy bài đăng."
        );
      }

      // Xóa mềm bài đăng.
      const now = new Date().toISOString();

      post.deletedAt = now;
      post.updatedAt = now;

      deletedPostIds.add(id);

      return success({
        postId: id,
        deleted: true,
      });
    },

    // GET /api/admin/comments
    async listComments(query = {}, signal) {
      const denied = guard("list");

      if (denied) return denied;

      if (signal?.aborted) {
        return failure(
          "NETWORK_ERROR",
          "Yêu cầu đã bị hủy."
        );
      }

      const page = query.page ?? 1;
      const limit = query.limit ?? 12;

      if (
        !validPagination(page, limit) ||
        (
          query.postId !== undefined &&
          !OBJECT_ID.test(query.postId)
        ) ||
        (
          query.authorId !== undefined &&
          !OBJECT_ID.test(query.authorId)
        ) ||
        (query.keyword?.trim().length ?? 0) > 100
      ) {
        return failure(
          "VALIDATION_ERROR",
          "Bộ lọc bình luận không hợp lệ."
        );
      }

      const keyword = normalizeKeyword(
        query.keyword ?? ""
      );

      const items = comments
        .filter((comment) => {
          if (
            query.postId &&
            comment.postId !==
              query.postId.toLowerCase()
          ) {
            return false;
          }

          if (
            query.authorId &&
            comment.authorId !==
              query.authorId.toLowerCase()
          ) {
            return false;
          }

          return normalizeKeyword(comment.content)
            .includes(keyword);
        })
        .map(toCommentDto);

      return success(
        paginate(
          newestFirst(items),
          page,
          limit
        )
      );
    },

    // DELETE /api/admin/comments/:id
    async deleteComment(commentId) {
      const denied = guard("mutation");

      if (denied) return denied;

      if (!OBJECT_ID.test(commentId)) {
        return failure(
          "VALIDATION_ERROR",
          "ID bình luận không hợp lệ."
        );
      }

      const id = commentId.toLowerCase();

      const target = comments.find(
        (item) => item._id === id
      );

      if (!target) {
        return failure(
          "NOT_FOUND",
          "Không tìm thấy bình luận."
        );
      }

      const beforeCount = comments.length;

      comments = comments.filter((item) => {
        if (item._id === target._id) {
          return false;
        }

        // Xóa bình luận gốc kèm toàn bộ
        // phản hồi thuộc cùng thread.
        if (
          target.parentId === null &&
          item.postId === target.postId &&
          item.parentId === target._id
        ) {
          return false;
        }

        return true;
      });

      return success({
        commentId: id,
        deleted: true,
        deletedCount:
          beforeCount - comments.length,
      });
    },
  };

  return {
    ...service,
    setScenario,
  };
}