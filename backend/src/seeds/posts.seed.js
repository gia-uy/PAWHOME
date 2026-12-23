/**
 * PawHome - Post seed
 * TV1 - Uy
 */

import mongoose from "mongoose";

import Post from "../models/Post.js";
import Upload from "../models/Upload.js";
import { AppError } from "../utils/appError.js";

import {
  createUploadService,
} from "../services/upload.service.js";

import {
  assertContentSeedTarget,
  postSeedFixtures,
} from "./content-fixtures.js";

export async function seedPosts() {
  assertContentSeedTarget();

  const uploadService = createUploadService({
    AppError,
  });

  await Post.init();
  await Upload.init();

  let inserted = 0;

  for (const fixture of postSeedFixtures) {
    const created =
      await mongoose.connection.transaction(
        async (session) => {
          const existing = await Post.findById(
            fixture.postId
          ).session(session);

          if (existing) {
            const valid =
              String(existing.authorId) ===
                fixture.authorId &&
              existing.type === fixture.data.type &&
              JSON.stringify(
                existing.imageIds.map(String)
              ) === JSON.stringify(
                fixture.data.imageIds
              );

            if (!valid) {
              throw new Error(
                "Post seed trùng với dữ liệu khác."
              );
            }

            return false;
          }

          // Tạo bài đăng theo dữ liệu đã validate.
          await new Post(
            fixture.data
          ).save({ session });

          // Gắn toàn bộ ảnh của bài đăng
          // bằng Upload Service hiện có.
          await uploadService.attachUploads({
            imageIds: fixture.data.imageIds,
            userId: fixture.authorId,
            purpose: "post",
            session,
          });

          return true;
        }
      );

    if (created) {
      inserted++;

      console.log(
        `Post seed: ${fixture.data.title}`
      );
    }
  }

  return {
    total: postSeedFixtures.length,
    inserted,
  };
}