/**
 * PawHome - SavedPost Mock Service
 * Contract v1.4, TV1-09 (Uy).
 * Dev/test only.
 */

import {
  createMockSavedPostRecords,
  type MockSavedPostRecord,
} from "@/mocks/savedPosts.mock";

import { mockPosts } from "@/mocks/posts.mock";

import type {
  ApiFailure,
  ApiResponse,
  PostDto,
} from "@/types/post";

import type {
  SavedPostDto,
  SavedPostListQuery,
  SavedPostListResult,
  SavedPostService,
  SavedPostStatusDto,
} from "@/types/savedPost";

export interface MockSavedPostActor {
  _id: string;
  role: "user" | "admin";
}

interface MockSavedPostServiceOptions {
  getActor?: () => MockSavedPostActor | null;
  initialRecords?: readonly MockSavedPostRecord[];
  shouldFail?: () => boolean;
}

const OBJECT_ID = /^[0-9a-fA-F]{24}$/;

// Chuẩn hóa response theo API Contract.

function success<T>(data: T): ApiResponse<T> {
  return {
    success: true,
    data,
    message: "Thành công",
  };
}

function failure(
  code: string,
  message: string,
): ApiFailure {
  return {
    success: false,
    data: null,
    code,
    message,
  };
}

function invalid(
  field: string,
  message: string,
): ApiFailure {
  return {
    ...failure(
      "VALIDATION_ERROR",
      "Dữ liệu không hợp lệ.",
    ),
    errors: [{ field, message }],
  };
}

function internalError(): ApiFailure {
  return failure(
    "INTERNAL_ERROR",
    "Không thể thực hiện thao tác lưu bài đăng.",
  );
}

function notFound(): ApiFailure {
  return failure(
    "NOT_FOUND",
    "Không tìm thấy bài đăng.",
  );
}

function validId(value: unknown): value is string {
  return typeof value === "string" &&
    OBJECT_ID.test(value);
}

// Kiểm tra phân trang.

function readInteger(
  input: unknown,
  fallback: number,
  max: number,
): number | null {
  if (input === undefined) return fallback;

  const value =
    typeof input === "number"
      ? input
      : typeof input === "string" &&
          /^\d+$/.test(input)
        ? Number(input)
        : NaN;

  return Number.isSafeInteger(value) &&
    value >= 1 &&
    value <= max
    ? value
    : null;
}

function readPagination(
  query: SavedPostListQuery,
): ApiResponse<{ page: number; limit: number }> {
  if (
    !query ||
    typeof query !== "object" ||
    Array.isArray(query) ||
    ![Object.prototype, null].includes(
      Object.getPrototypeOf(query),
    )
  ) {
    return invalid(
      "query",
      "Dữ liệu không hợp lệ.",
    );
  }

  for (const key of Object.keys(query)) {
    if (!["page", "limit"].includes(key)) {
      return invalid(
        key,
        "Tham số không được phép.",
      );
    }
  }

  const page = readInteger(
    query.page,
    1,
    Number.MAX_SAFE_INTEGER,
  );

  const limit = readInteger(
    query.limit,
    12,
    50,
  );

  if (page === null) {
    return invalid(
      "page",
      "Số trang không hợp lệ.",
    );
  }

  if (limit === null) {
    return invalid(
      "limit",
      "Giới hạn phải từ 1 đến 50.",
    );
  }

  if (!Number.isSafeInteger((page - 1) * limit)) {
    return invalid(
      "page",
      "Số trang vượt quá phạm vi hỗ trợ.",
    );
  }

  return success({ page, limit });
}

// Sao chép Post DTO, không thay đổi fixture gốc.

function copyPost(post: PostDto): PostDto {
  return {
    ...post,
    author: { ...post.author },
    colors: [...post.colors],
    images: post.images.map(
      (image) => ({ ...image }),
    ),
  };
}

export function createMockSavedPostService({
  getActor = () => null,
  initialRecords = createMockSavedPostRecords(),
  shouldFail = () => false,
}: MockSavedPostServiceOptions = {}): SavedPostService {

  let records = initialRecords.map(
    (record) => ({ ...record }),
  );

  let nextIndex = 1000;

  // Kiểm tra tài khoản Mock.

  function authenticate(): ApiResponse<string> {
    const actor = getActor();

    if (!actor || !validId(actor._id)) {
      return failure(
        "UNAUTHORIZED",
        "Vui lòng đăng nhập.",
      );
    }

    if (!["user", "admin"].includes(actor.role)) {
      return failure(
        "FORBIDDEN",
        "Bạn không có quyền thực hiện.",
      );
    }

    return success(actor._id.toLowerCase());
  }

  // mockPosts đã loại bài hidden/deleted
  // và chứa cả bài completed.

  function findPublicPost(
    postId: string,
  ): PostDto | undefined {
    return mockPosts.find(
      (post) => post._id === postId,
    );
  }

  function nextSavedId(): string {
    let id: string;

    do {
      nextIndex++;

      id =
        "5" +
        nextIndex
          .toString(16)
          .padStart(23, "0");
    } while (
      records.some(
        (record) => record._id === id,
      )
    );

    return id;
  }

  function findSaved(
    userId: string,
    postId: string,
  ) {
    return records.find(
      (record) =>
        record.userId === userId &&
        record.postId === postId,
    );
  }

  // GET /api/saved-posts

  async function listSavedPosts(
    query: SavedPostListQuery = {},
    signal?: AbortSignal,
  ): Promise<ApiResponse<SavedPostListResult>> {
    signal?.throwIfAborted();

    const auth = authenticate();

    if (!auth.success) return auth;
    if (shouldFail()) return internalError();

    const pagination = readPagination(query);

    if (!pagination.success) return pagination;

    const { page, limit } = pagination.data;

    const visible: SavedPostDto[] = [];

    for (const record of records) {

      // Chỉ đọc SavedPost của chính tài khoản.

      if (record.userId !== auth.data) continue;

      const post = findPublicPost(record.postId);

      // Loại bài hidden/deleted.

      if (!post) continue;

      visible.push({
        _id: record._id,
        post: copyPost(post),
        createdAt: record.createdAt,
      });
    }

    // Sắp xếp theo thời điểm lưu mới nhất.

    visible.sort(
      (a, b) =>
        Date.parse(b.createdAt) -
          Date.parse(a.createdAt) ||
        b._id.localeCompare(a._id),
    );

    const offset = (page - 1) * limit;
    const total = visible.length;

    return success({
      items: visible.slice(
        offset,
        offset + limit,
      ),
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    });
  }

  // GET /api/saved-posts/:postId

  async function getSavedPostStatus(
    postId: string,
    signal?: AbortSignal,
  ): Promise<ApiResponse<SavedPostStatusDto>> {
    signal?.throwIfAborted();

    const auth = authenticate();

    if (!auth.success) return auth;
    if (shouldFail()) return internalError();

    if (!validId(postId)) {
      return invalid(
        "postId",
        "ID bài đăng không hợp lệ.",
      );
    }

    const id = postId.toLowerCase();

    if (!findPublicPost(id)) return notFound();

    return success({
      postId: id,
      isSaved: Boolean(
        findSaved(auth.data, id),
      ),
    });
  }

  // POST /api/saved-posts/:postId

  async function savePost(
    postId: string,
  ): Promise<ApiResponse<SavedPostStatusDto>> {
    const auth = authenticate();

    if (!auth.success) return auth;
    if (shouldFail()) return internalError();

    if (!validId(postId)) {
      return invalid(
        "postId",
        "ID bài đăng không hợp lệ.",
      );
    }

    const id = postId.toLowerCase();

    if (!findPublicPost(id)) return notFound();

    // Nếu đã lưu, không tạo thêm record
    // và không thay đổi createdAt.

    if (!findSaved(auth.data, id)) {
      records.push({
        _id: nextSavedId(),
        userId: auth.data,
        postId: id,
        createdAt: new Date().toISOString(),
      });
    }

    return success({
      postId: id,
      isSaved: true,
    });
  }

  // DELETE /api/saved-posts/:postId

  async function unsavePost(
    postId: string,
  ): Promise<ApiResponse<SavedPostStatusDto>> {
    const auth = authenticate();

    if (!auth.success) return auth;
    if (shouldFail()) return internalError();

    if (!validId(postId)) {
      return invalid(
        "postId",
        "ID bài đăng không hợp lệ.",
      );
    }

    const id = postId.toLowerCase();

    // Chỉ xóa liên kết SavedPost,
    // không thay đổi bài đăng gốc.

    records = records.filter(
      (record) =>
        !(
          record.userId === auth.data &&
          record.postId === id
        ),
    );

    return success({
      postId: id,
      isSaved: false,
    });
  }

  return {
    listSavedPosts,
    getSavedPostStatus,
    savePost,
    unsavePost,
  };
}