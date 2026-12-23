/**
 * PawHome - SavedPost seed
 * TV1 - Uy
 */

import SavedPost from "../models/SavedPost.js";
import Post from "../models/Post.js";
import { User } from "../models/user.model.js";

import {
  USER_012,
  USER_013,
  USER_014,
  USER_015,
  assertContentSeedTarget,
  seedObjectId,
} from "./content-fixtures.js";

const rows = [
  [USER_012, 2],
  [USER_012, 5],
  [USER_013, 12],
  [USER_014, 1],
  [USER_014, 6],
  [USER_015, 9],
];

export const savedPostSeedFixtures = rows.map(
  ([userId, postNumber], index) => ({
    _id: seedObjectId("74", index + 1),
    userId,
    postId: seedObjectId("71", postNumber),
  })
);

export async function seedSavedPosts() {
  assertContentSeedTarget();

  await SavedPost.init();

  let inserted = 0;

  for (const fixture of savedPostSeedFixtures) {
    const existing = await SavedPost.findById(
      fixture._id
    );

    if (existing) {
      const valid =
        String(existing.userId) === fixture.userId &&
        String(existing.postId) === fixture.postId;

      if (!valid) {
        throw new Error(
          "SavedPost seed trùng với dữ liệu khác."
        );
      }

      continue;
    }

    const alreadySaved = await SavedPost.exists({
      userId: fixture.userId,
      postId: fixture.postId,
    });

    if (alreadySaved) {
      continue;
    }

    const user = await User.exists({
      _id: fixture.userId,
      deletedAt: null,
      isEmailVerified: true,
      isLocked: false,
    });

    if (!user) {
      throw new Error(
        "Không tìm thấy người dùng seed hợp lệ."
      );
    }

    const post = await Post.exists({
      _id: fixture.postId,
      deletedAt: null,
      isHidden: false,
    });

    if (!post) {
      throw new Error(
        "Bài đăng được lưu không còn công khai."
      );
    }

    await new SavedPost(fixture).save();

    inserted++;
  }

  return {
    total: savedPostSeedFixtures.length,
    inserted,
  };
}