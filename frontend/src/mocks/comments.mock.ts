
/**
 * PawHome - Comment fixtures
 * Contract v1.4, TV1-08 (Uy).
 * Fictional dev/test data only.
 */

import type { CommentDto } from "@/types/comment";

export type MockCommentRecord = Omit<
  CommentDto,
  | "author"
  | "replyToUser"
  | "replyCount"
  | "isEdited"
>;

// Match the existing IDs in posts.mock.ts.
// 1: users, 3: posts, 4: comments.
function fixtureId(
  namespace: "1" | "3" | "4",
  index: number,
): string {
  return namespace + index.toString(16).padStart(23, "0");
}

interface CommentSeedOptions {
  parentIndex?: number;
  replyToAuthorIndex?: number;
  updatedAt?: string;
}

function createRecord(
  index: number,
  postIndex: number,
  authorIndex: number,
  content: string,
  createdAt: string,
  options: CommentSeedOptions = {},
): MockCommentRecord {
  return {
    _id: fixtureId("4", index),
    postId: fixtureId("3", postIndex),
    authorId: fixtureId("1", authorIndex),

    content,

    parentId:
      options.parentIndex === undefined
        ? null
        : fixtureId("4", options.parentIndex),

    replyToUserId:
      options.replyToAuthorIndex === undefined
        ? null
        : fixtureId("1", options.replyToAuthorIndex),

    createdAt,

    updatedAt:
      options.updatedAt ??
      createdAt,
  };
}

export const mockCommentRecords: readonly MockCommentRecord[] = [
  // Post 1: normal root.
  createRecord(
    1, 1, 2,
    "Bạn có thể cho mình biết bé đi lạc ở khu vực nào không?",
    "2026-12-15T01:00:00.000Z",
  ),

  // Reply to root.
  createRecord(
    2, 1, 1,
    "Bé đi lạc gần khu dân cư Linh Xuân bạn nhé.",
    "2026-12-15T01:30:00.000Z",
    {
      parentIndex: 1,
      replyToAuthorIndex: 2,
    },
  ),

  // Reply to a reply, still pointing to root 1.
  createRecord(
    3, 1, 3,
    "Mình sẽ để ý giúp bạn!",
    "2026-12-15T02:00:00.000Z",
    {
      parentIndex: 1,
      replyToAuthorIndex: 1,
    },
  ),

  // Edited root.
  createRecord(
    4, 1, 3,
    "Mong bé Mướp sớm trở về với gia đình.",
    "2026-12-16T03:00:00.000Z",
    {
      updatedAt: "2026-12-16T03:30:00.000Z",
    },
  ),

  // Post 2: normal comments.
  createRecord(
    9, 2, 1,
    "Bé có đeo vòng cổ khi được tìm thấy không?",
    "2026-12-17T01:00:00.000Z",
  ),

  createRecord(
    10, 2, 2,
    "Mình không thấy bé đeo vòng cổ.",
    "2026-12-17T01:30:00.000Z",
    {
      parentIndex: 9,
      replyToAuthorIndex: 1,
    },
  ),

  createRecord(
    11, 2, 5,
    "Hy vọng bé sớm tìm được chủ.",
    "2026-12-18T02:00:00.000Z",
  ),

  createRecord(
    12, 2, 1,
    "Mình đã chia sẻ bài đăng cho mọi người.",
    "2026-12-18T03:00:00.000Z",
  ),
];

// Each mock service instance receives an independent copy.
export function createMockCommentRecords(): MockCommentRecord[] {
  return mockCommentRecords.map((record) => ({
    ...record,
  }));
}

// Same rule as the real Post service: all existing root comments and replies count.
export function getMockCommentCount(
  postId: string,
  records: readonly MockCommentRecord[] = mockCommentRecords,
): number {
  return records.filter(
    (record) => record.postId === postId,
  ).length;
}
