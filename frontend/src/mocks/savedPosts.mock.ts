/**
 * PawHome - SavedPost fixtures
 * Contract v1.4, TV1-09 (Uy).
 * Dev/test only.
 */

export interface MockSavedPostRecord {
  _id: string;
  userId: string;
  postId: string;
  createdAt: string;
}

function fixtureId(
  namespace: "1" | "3" | "5",
  index: number,
): string {
  return namespace + index.toString(16).padStart(23, "0");
}

function createRecord(
  index: number,
  userIndex: number,
  postIndex: number,
  createdAt: string,
): MockSavedPostRecord {
  return {
    _id: fixtureId("5", index),
    userId: fixtureId("1", userIndex),
    postId: fixtureId("3", postIndex),
    createdAt,
  };
}

export const mockSavedPostRecords: readonly MockSavedPostRecord[] = [
  // User 1: bài active, completed, hidden và deleted.
  createRecord(1, 1, 1, "2026-12-18T01:00:00.000Z"),
  createRecord(2, 1, 10, "2026-12-18T02:00:00.000Z"),
  createRecord(3, 1, 13, "2026-12-18T03:00:00.000Z"),
  createRecord(4, 1, 14, "2026-12-18T04:00:00.000Z"),

  // User 2: danh sách lưu bài riêng.
  createRecord(5, 2, 1, "2026-12-18T05:00:00.000Z"),
  createRecord(6, 2, 3, "2026-12-18T06:00:00.000Z"),
];

// Tạo bản sao độc lập cho mỗi Mock Service.
export function createMockSavedPostRecords(): MockSavedPostRecord[] {
  return mockSavedPostRecords.map((record) => ({ ...record }));
}