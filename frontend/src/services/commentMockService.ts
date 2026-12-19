
/**
 * PawHome - Comment Mock Service
 * Contract v1.4, TV1-08 (Uy).
 * Dev/test only. Not a production authentication mechanism.
 */

import {
  createMockCommentRecords,
  type MockCommentRecord,
} from "@/mocks/comments.mock";

import {
  mockPostAuthors,
  mockPostRecords,
} from "@/mocks/posts.mock";

import type {
  CommentDto,
  CommentListQuery,
  CommentListResult,
  CommentService,
  CommentUser,
  CreateCommentPayload,
  UpdateCommentPayload,
  DeleteCommentResult,
} from "@/types/comment";

import type {
  ApiFailure,
  ApiResponse,
} from "@/types/post";

export interface MockCommentActor extends CommentUser {
  role: "user" | "admin";
}

interface MockCommentServiceOptions {
  getActor?: () => MockCommentActor | null;
  initialRecords?: readonly MockCommentRecord[];
  shouldFail?: () => boolean;
}

const OBJECT_ID = /^[0-9a-fA-F]{24}$/;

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
  errors?: { field: string; message: string }[],
): ApiFailure {
  return {
    success: false,
    data: null,
    code,
    message,
    ...(errors?.length ? { errors } : {}),
  };
}

function invalid(
  field: string,
  message: string,
): ApiFailure {
  return failure(
    "VALIDATION_ERROR",
    "Dữ liệu không hợp lệ.",
    [{ field, message }],
  );
}

function notFound(): ApiFailure {
  return failure(
    "NOT_FOUND",
    "Không tìm thấy bài đăng hoặc bình luận.",
  );
}

function internalError(): ApiFailure {
  return failure(
    "INTERNAL_ERROR",
    "Không thể thực hiện thao tác bình luận.",
  );
}

function validId(value: unknown): value is string {
  return typeof value === "string" && OBJECT_ID.test(value);
}

function readContent(value: unknown): ApiResponse<string> {
  if (typeof value !== "string") {
    return invalid("content", "Nội dung không hợp lệ.");
  }

  const content = value.trim();

  if (content.length < 1 || content.length > 500) {
    return invalid(
      "content",
      "Nội dung phải từ 1 đến 500 ký tự.",
    );
  }

  return success(content);
}

function readPagination(
  query: CommentListQuery,
): ApiResponse<{ page: number; limit: number }> {
  for (const key of Object.keys(query)) {
    if (!["page", "limit"].includes(key)) {
      return invalid(key, "Tham số không được phép.");
    }
  }

  const page = query.page === undefined ? 1 : query.page;
  const limit = query.limit === undefined ? 12 : query.limit;

  if (!Number.isSafeInteger(page) || page < 1) {
    return invalid("page", "Số trang không hợp lệ.");
  }

  if (
    !Number.isSafeInteger(limit) ||
    limit < 1 ||
    limit > 50
  ) {
    return invalid("limit", "Giới hạn phải từ 1 đến 50.");
  }

  if (!Number.isSafeInteger((page - 1) * limit)) {
    return invalid("page", "Số trang vượt quá phạm vi hỗ trợ.");
  }

  return success({ page, limit });
}

export function createMockCommentService({
  getActor = () => null,
  initialRecords = createMockCommentRecords(),
  shouldFail = () => false,
}: MockCommentServiceOptions = {}): CommentService {
  // Every instance owns independent mutable records.
  let records = initialRecords.map((record) => ({
    ...record,
  }));

  const users = new Map<string, CommentUser>(
    mockPostAuthors.map((user) => [
      user._id,
      { ...user },
    ]),
  );

  let nextIndex = 1000;

  function nextCommentId(): string {
    let id: string;

    do {
      nextIndex++;

      id = "4" + nextIndex.toString(16).padStart(23, "0");
    } while (records.some((record) => record._id === id));

    return id;
  }

  function authenticate(): ApiResponse<MockCommentActor> {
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

    users.set(actor._id, {
      _id: actor._id,
      name: actor.name,
      avatarUrl: actor.avatarUrl,
    });

    return success(actor);
  }

  function isPublicPost(postId: string): boolean {
    return mockPostRecords.some(
      (post) =>
        post._id === postId &&
        !post.isHidden &&
        post.deletedAt === null,
    );
  }

  function threadReplies(
    root: MockCommentRecord,
  ): MockCommentRecord[] {
    return records.filter(
      (record) =>
        record.parentId === root._id &&
        record.postId === root.postId,
    );
  }

  function getUser(id: string): CommentUser {
    const user = users.get(id);

    if (!user) {
      throw new Error("Missing mock comment user.");
    }

    return { ...user };
  }

  function toDto(record: MockCommentRecord): CommentDto {
    const replyCount =
      record.parentId === null
        ? threadReplies(record).length
        : 0;

    return {
      _id: record._id,
      postId: record.postId,
      authorId: record.authorId,
      author: getUser(record.authorId),
      content: record.content,
      parentId: record.parentId,
      replyToUserId: record.replyToUserId,

      replyToUser:
        record.replyToUserId === null
          ? null
          : getUser(record.replyToUserId),

      replyCount,

      isEdited:
        Date.parse(record.updatedAt) >
        Date.parse(record.createdAt),

      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    };
  }

  function sortComments(
    items: MockCommentRecord[],
    oldestFirst = false,
  ): MockCommentRecord[] {
    const direction = oldestFirst ? 1 : -1;

    return [...items].sort(
      (a, b) =>
        direction *
        (
          Date.parse(a.createdAt) -
          Date.parse(b.createdAt) ||
          a._id.localeCompare(b._id)
        ),
    );
  }

  function paginate(
    items: MockCommentRecord[],
    page: number,
    limit: number,
  ): ApiResponse<CommentListResult> {
    return success({
      items: items
        .slice((page - 1) * limit, page * limit)
        .map(toDto),

      page,
      limit,
      total: items.length,
      totalPages: Math.ceil(items.length / limit),
    });
  }

  function findOwnedComment(
    id: string,
    actor: MockCommentActor,
  ): ApiResponse<MockCommentRecord> {
    if (!validId(id)) {
      return invalid("commentId", "ID không hợp lệ.");
    }

    const record = records.find(
      (item) =>
        item._id === id.toLowerCase(),
    );

    if (!record || !isPublicPost(record.postId)) {
      return notFound();
    }

    if (record.authorId !== actor._id) {
      return failure(
        "FORBIDDEN",
        "Bạn không có quyền thao tác bình luận này.",
      );
    }

    return success(record);
  }

  function nextTimestamp(previous: string): string {
    return new Date(
      Math.max(Date.now(), Date.parse(previous) + 1),
    ).toISOString();
  }

  async function listRootComments(
    postId: string,
    query: CommentListQuery = {},
  ): Promise<ApiResponse<CommentListResult>> {
    if (shouldFail()) return internalError();

    if (!validId(postId)) {
      return invalid("postId", "ID bài đăng không hợp lệ.");
    }

    const pagination = readPagination(query);

    if (!pagination.success) return pagination;

    const id = postId.toLowerCase();

    if (!isPublicPost(id)) return notFound();

    const roots = records.filter(
      (record) =>
        record.postId === id &&
        record.parentId === null,
    );

    return paginate(
      sortComments(roots),
      pagination.data.page,
      pagination.data.limit,
    );
  }

  async function listReplies(
    commentId: string,
    query: CommentListQuery = {},
  ): Promise<ApiResponse<CommentListResult>> {
    if (shouldFail()) return internalError();

    if (!validId(commentId)) {
      return invalid("commentId", "ID bình luận không hợp lệ.");
    }

    const pagination = readPagination(query);

    if (!pagination.success) return pagination;

    const root = records.find(
      (record) =>
        record._id === commentId.toLowerCase() &&
        record.parentId === null,
    );

    if (!root || !isPublicPost(root.postId)) {
      return notFound();
    }

    const replies = threadReplies(root);

    return paginate(
      sortComments(replies, true),
      pagination.data.page,
      pagination.data.limit,
    );
  }

  async function createComment(
    postId: string,
    input: CreateCommentPayload,
  ): Promise<ApiResponse<CommentDto>> {
    const auth = authenticate();

    if (!auth.success) return auth;
    if (shouldFail()) return internalError();

    if (!validId(postId)) {
      return invalid("postId", "ID bài đăng không hợp lệ.");
    }

    const id = postId.toLowerCase();

    if (!isPublicPost(id)) return notFound();

    if (!input || typeof input !== "object" || Array.isArray(input)) {
      return invalid("body", "Dữ liệu không hợp lệ.");
    }

    for (const key of Object.keys(input)) {
      if (!["content", "parentId", "replyToUserId"].includes(key)) {
        return invalid(key, "Trường này không được phép.");
      }
    }

    const content = readContent(input.content);

    if (!content.success) return content;

    let parentId: string | null = null;
    let replyToUserId: string | null = null;

    if (input.parentId != null) {
      if (!validId(input.parentId)) {
        return invalid("parentId", "ID không hợp lệ.");
      }

      if (!validId(input.replyToUserId)) {
        return invalid(
          "replyToUserId",
          "Phải xác định người được trả lời.",
        );
      }

      parentId = input.parentId.toLowerCase();
      replyToUserId = input.replyToUserId.toLowerCase();

      const root = records.find(
        (record) =>
          record._id === parentId &&
          record.postId === id &&
          record.parentId === null,
      );

      if (!root) {
        return invalid(
          "parentId",
          "Bình luận gốc không hợp lệ hoặc đã bị xóa.",
        );
      }

      const targetExists =
        root.authorId === replyToUserId ||
        threadReplies(root).some(
          (reply) => reply.authorId === replyToUserId,
        );

      if (!targetExists) {
        return invalid(
          "replyToUserId",
          "Người được trả lời không thuộc thread.",
        );
      }
    } else if (input.replyToUserId != null) {
      return invalid(
        "replyToUserId",
        "Bình luận gốc không được có người nhận trả lời.",
      );
    }

    const now = new Date().toISOString();

    const record: MockCommentRecord = {
      _id: nextCommentId(),
      postId: id,
      authorId: auth.data._id,
      content: content.data,
      parentId,
      replyToUserId,
      createdAt: now,
      updatedAt: now,
    };

    records.push(record);

    return success(toDto(record));
  }

  async function updateComment(
    commentId: string,
    input: UpdateCommentPayload,
  ): Promise<ApiResponse<CommentDto>> {
    const auth = authenticate();

    if (!auth.success) return auth;
    if (shouldFail()) return internalError();

    if (!input || typeof input !== "object" || Array.isArray(input)) {
      return invalid("body", "Dữ liệu không hợp lệ.");
    }

    for (const key of Object.keys(input)) {
      if (key !== "content") {
        return invalid(key, "Trường này không được phép.");
      }
    }

    const content = readContent(input.content);

    if (!content.success) return content;

    const owned = findOwnedComment(commentId, auth.data);

    if (!owned.success) return owned;

    const record = owned.data;

    if (record.content !== content.data) {
      record.content = content.data;
      record.updatedAt = nextTimestamp(record.updatedAt);
    }

    return success(toDto(record));
  }

  async function deleteComment(
    commentId: string,
  ): Promise<ApiResponse<DeleteCommentResult>> {
    const auth = authenticate();

    if (!auth.success) return auth;
    if (shouldFail()) return internalError();

    const owned = findOwnedComment(commentId, auth.data);

    if (!owned.success) return owned;

    const record = owned.data;

    const beforeCount = records.length;

    // Deleting a root removes the complete thread, regardless of reply authors.
    // Deleting a reply removes only that record.
    records = records.filter(
      (item) =>
        item._id !== record._id &&
        !(
          record.parentId === null &&
          item.postId === record.postId &&
          item.parentId === record._id
        ),
    );

    return success({
      commentId: record._id,
      deleted: true,
      deletedCount: beforeCount - records.length,
    });
  }

  return {
    listRootComments,
    listReplies,
    createComment,
    updateComment,
    deleteComment,
  };
}
