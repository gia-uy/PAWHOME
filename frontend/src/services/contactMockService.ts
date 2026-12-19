/**
 * PawHome - Conversation mock for Post Contact
 * Contract v1.4, TV1-10 (Uy).
 * Dev/test only. Does not create actual conversations.
 */

import { mockPosts } from "@/mocks/posts.mock";

import type { ApiFailure } from "@/types/post";

import type {
  OpenConversation,
  OpenConversationResult,
} from "@/types/postContact";

export interface MockContactActor {
  _id: string;
  role: "user" | "admin";
  isLocked?: boolean;
}

interface MockContactOptions {
  getActor: () => MockContactActor | null;
  shouldFail?: () => boolean;
  isUserLocked?: (userId: string) => boolean;
}

const OBJECT_ID = /^[0-9a-fA-F]{24}$/;

function fixtureId(
  namespace: "1" | "3" | "6",
  index: number,
): string {
  return namespace + index.toString(16).padStart(23, "0");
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

function success(
  conversationId: string,
  isNew: boolean,
) {
  return {
    success: true as const,
    data: {
      conversationId,
      isNew,
    } satisfies OpenConversationResult,
    message: "Thành công",
  };
}

function conversationKey(
  postId: string,
  ownerId: string,
  requesterId: string,
): string {
  return [postId, ownerId, requesterId].join(":");
}

export function createMockContactService({
  getActor,
  shouldFail = () => false,
  isUserLocked = () => false,
}: MockContactOptions): {
  openConversation: OpenConversation;
} {
  // Dữ liệu cuộc trò chuyện có sẵn để kiểm thử.
  const conversations = new Map<string, string>([
    [
      conversationKey(
        fixtureId("3", 1),
        fixtureId("1", 1),
        fixtureId("1", 2),
      ),
      fixtureId("6", 1),
    ],
    [
      conversationKey(
        fixtureId("3", 10),
        fixtureId("1", 2),
        fixtureId("1", 1),
      ),
      fixtureId("6", 2),
    ],
  ]);

  let nextIndex = 1000;

  const openConversation: OpenConversation = async (
    postId,
  ) => {
    const actor = getActor();

    if (!actor || !OBJECT_ID.test(actor._id)) {
      return failure(
        "UNAUTHORIZED",
        "Vui lòng đăng nhập.",
      );
    }

    if (!["user", "admin"].includes(actor.role)) {
      return failure(
        "FORBIDDEN",
        "Bạn không có quyền liên hệ.",
      );
    }

    const requesterId = actor._id.toLowerCase();

    if (actor.isLocked || isUserLocked(requesterId)) {
      return failure(
        "ACCOUNT_LOCKED",
        "Tài khoản của bạn đã bị khóa.",
      );
    }

    if (shouldFail()) {
      return failure(
        "INTERNAL_ERROR",
        "Không thể mở cuộc trò chuyện. Vui lòng thử lại.",
      );
    }

    if (
      typeof postId !== "string" ||
      !OBJECT_ID.test(postId)
    ) {
      return {
        ...failure(
          "VALIDATION_ERROR",
          "ID bài đăng không hợp lệ.",
        ),
        errors: [
          {
            field: "postId",
            message: "ID bài đăng không hợp lệ.",
          },
        ],
      };
    }

    const id = postId.toLowerCase();

    // mockPosts đã loại bài hidden/deleted.
    const post = mockPosts.find(
      (item) => item._id === id,
    );

    if (!post) {
      return failure(
        "NOT_FOUND",
        "Bài đăng không còn công khai.",
      );
    }

    if (post.authorId === requesterId) {
      return failure(
        "FORBIDDEN",
        "Bạn không thể liên hệ với bài đăng của chính mình.",
      );
    }

    const key = conversationKey(
      id,
      post.authorId,
      requesterId,
    );

    const existingId = conversations.get(key);

    // Completed vẫn mở được chat đã tồn tại.
    // Khóa người đăng không xóa lịch sử chat đã có.
    if (existingId) {
      return success(existingId, false);
    }

    if (post.status === "completed") {
      return failure(
        "CHAT_DISABLED",
        "Bài đăng đã hoàn thành, không thể tạo cuộc trò chuyện mới.",
      );
    }

    if (isUserLocked(post.authorId)) {
      return failure(
        "CHAT_DISABLED",
        "Không thể liên hệ người đăng lúc này.",
      );
    }

    const conversationId = fixtureId("6", nextIndex++);

    conversations.set(key, conversationId);

    return success(conversationId, true);
  };

  return {
    openConversation,
  };
}