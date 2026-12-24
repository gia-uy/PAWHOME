import type {
  ApiFailure,
  ApiResponse,
  OwnerPostDto,
  PostType,
  PostStatus,
} from "@/types/post";

import type {
  OwnerPostService,
} from "@/services/postOwnerService";

import {
  mockPosts,
  mockPostAuthors,
} from "@/mocks/posts.mock";

export type StatusPreviewFailure =
  | "none"
  | "403"
  | "404"
  | "500"
  | "network";

function success<T>(data: T): ApiResponse<T> {
  return {
    success: true,
    data,
    message: "Thành công",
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

interface PreviewSeed {
  type: PostType;
  status: PostStatus;
  label: string;
  hidden?: boolean;
}

// Chỉ tạo dữ liệu kiểm thử độc lập.
// Không sửa mockPosts dùng chung.
function createFixtures(): OwnerPostDto[] {
  const author = mockPostAuthors[0];

  const seeds: PreviewSeed[] = [
    {
      type: "lost",
      status: "active",
      label: "Thất lạc",
    },
    {
      type: "found",
      status: "active",
      label: "Tìm chủ",
    },
    {
      type: "adoption",
      status: "active",
      label: "Nhận nuôi",
    },
    {
      type: "lost",
      status: "completed",
      label: "Đã tìm thấy ",
    },
    {
      type: "found",
      status: "completed",
      label: "Đã gặp lại chủ",
    },
    {
      type: "adoption",
      status: "completed",
      label: "Đã được nhận nuôi",
    },
    {
      type: "adoption",
      status: "active",
      label: "Bài đang bị ẩn",
      hidden: true,
    },

    // Thêm dữ liệu để kiểm thử phân trang
    ...Array.from(
      { length: 9 },
      (_, index): PreviewSeed => ({
        type: "lost",
        status: "active",
        label: `Bài kiểm thử phân trang ${index + 1}`,
      })
    ),
  ];

  return seeds.map((seed, index) => {
    const source = mockPosts.find(
      (post) => post.type === seed.type
    );

    if (!source) {
      throw new Error(
        `Missing fixture: ${seed.type}`
      );
    }

    const id =
      "3" + (100 + index)
        .toString(16)
        .padStart(23, "0");

    const createdAt = new Date(
      Date.UTC(2026, 11, 18) -
      index * 60 * 60 * 1000
    ).toISOString();

    return {
      ...source,

      _id: id,
      authorId: author._id,
      author: { ...author },

      title: seed.label,

      images: source.images.map(
        (image, imageIndex) => ({
          ...image,
          imageId:
            "2" + (1000 + index * 10 + imageIndex)
              .toString(16)
              .padStart(23, "0"),
        })
      ),

      status: seed.status,
      isHidden: seed.hidden ?? false,
      deletedAt: null,
      createdAt,
      updatedAt: createdAt,
    };
  });
}

// Chỉ sử dụng cho Status Preview
export function createMockPostStatusService() {
  let posts = createFixtures();

  let failureMode: StatusPreviewFailure = "none";
  let delayMs = 500;

  const service: OwnerPostService = {
    async listMine(query = {}, signal) {
      if (signal?.aborted) {
        throw new DOMException(
          "Request aborted",
          "AbortError"
        );
      }

      const status = query.status ?? "all";
      const page = query.page ?? 1;
      const limit = query.limit ?? 12;

      const filtered = posts
        .filter(
          (post) =>
            status === "all" ||
            post.status === status
        )
        .sort(
          (a, b) =>
            Date.parse(b.createdAt) -
            Date.parse(a.createdAt) ||
            b._id.localeCompare(a._id)
        );

      return success({
        items: filtered.slice(
          (page - 1) * limit,
          page * limit
        ),
        page,
        limit,
        total: filtered.length,
        totalPages: Math.ceil(
          filtered.length / limit
        ),
      });
    },

    async getMineById(id) {
      const post = posts.find(
        (item) => item._id === id
      );

      return post
        ? success(post)
        : failure(
          "NOT_FOUND",
          "Không tìm thấy bài đăng."
        );
    },

    async createPost() {
      return failure(
        "INTERNAL_ERROR",
        "Preview này không kiểm thử tạo bài."
      );
    },

    async updatePost() {
      return failure(
        "INTERNAL_ERROR",
        "Preview này không kiểm thử sửa nội dung."
      );
    },

    async deletePost(id) {
      const post = posts.find(
        (item) => item._id === id
      );

      if (!post) {
        return failure(
          "NOT_FOUND",
          "Không tìm thấy bài đăng."
        );
      }

      posts = posts.filter(
        (item) => item._id !== id
      );

      return success({
        postId: id,
        deleted: true as const,
      });
    },

    async updatePostStatus(id, payload) {
      const currentFailure = failureMode;

      await new Promise<void>((resolve) => {
        setTimeout(resolve, delayMs);
      });

      if (currentFailure === "403") {
        return failure(
          "FORBIDDEN",
          "Bạn không có quyền cập nhật trạng thái."
        );
      }

      if (currentFailure === "404") {
        return failure(
          "NOT_FOUND",
          "Không tìm thấy bài đăng."
        );
      }

      if (currentFailure === "500") {
        return failure(
          "INTERNAL_ERROR",
          "Không thể cập nhật trạng thái bài đăng."
        );
      }

      if (currentFailure === "network") {
        return failure(
          "NETWORK_ERROR",
          "Không thể kết nối máy chủ. Vui lòng thử lại."
        );
      }

      if (
        payload.status !== "active" &&
        payload.status !== "completed"
      ) {
        return failure(
          "VALIDATION_ERROR",
          "Trạng thái không hợp lệ."
        );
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

      const updated: OwnerPostDto = {
        ...post,
        status: payload.status,
        updatedAt: new Date().toISOString(),
      };

      posts = posts.map(
        (item) =>
          item._id === id ? updated : item
      );

      return success(updated);
    },
  };

  return {
    service,

    setFailureMode(value: StatusPreviewFailure) {
      failureMode = value;
    },

    setSlowResponse(value: boolean) {
      delayMs = value ? 2500 : 500;
    },
  };
}