/**
 * PawHome - Comment seed
 * TV1 - Uy
 */

import mongoose from "mongoose";

import Comment from "../models/Comment.js";
import Post from "../models/Post.js";
import { User } from "../models/user.model.js";

import {
  USER_1,
  USER_2,
  USER_009,
  USER_012,
  USER_013,
  USER_014,
  USER_015,
  assertContentSeedTarget,
  seedObjectId,
} from "./content-fixtures.js";

function root(
  index,
  postNumber,
  authorId,
  content
) {
  return {
    _id: seedObjectId("73", index),
    postId: seedObjectId("71", postNumber),
    authorId,
    content,
    parentId: null,
    replyToUserId: null,
  };
}

function reply(
  index,
  postNumber,
  rootNumber,
  authorId,
  replyToUserId,
  content
) {
  return {
    _id: seedObjectId("73", index),
    postId: seedObjectId("71", postNumber),
    authorId,
    content,
    parentId: seedObjectId("73", rootNumber),
    replyToUserId,
  };
}

export const commentSeedFixtures = [
  root(
    1, 1, USER_012,
    "Mình thấy một bé mèo có màu lông tương tự."
  ),

  root(
    2, 1, USER_013,
    "Mong bé sớm được về nhà."
  ),

  root(
    3, 2, USER_014,
    "Mình đã chia sẻ bài đăng cho bạn bè."
  ),

  root(
    4, 5, USER_015,
    "Bé có đeo vòng cổ không bạn?"
  ),

  root(
    5, 6, USER_012,
    "Mong tìm được chủ của bé."
  ),

  root(
    6, 9, USER_013,
    "Bé thỏ đáng yêu quá!"
  ),

  // Bình luận có trước khi bài bị Admin ẩn.
  root(
    7, 4, USER_014,
    "Mình sẽ lưu ý khi đi qua khu vực này."
  ),

  root(
    8, 12, USER_015,
    "Bé mèo còn tìm người nhận nuôi không?"
  ),

  reply(
    9, 1, 1, USER_1, USER_012,
    "Cảm ơn bạn. Mình sẽ liên hệ thêm nhé."
  ),

  reply(
    10, 1, 1, USER_1, USER_012,
    "Bạn có thể gửi thêm thông tin qua chat không?"
  ),

  reply(
    11, 5, 4, USER_2, USER_015,
    "Mình chưa thấy bé đeo vòng cổ."
  ),

  reply(
    12, 9, 6, USER_009, USER_013,
    "Cảm ơn bạn đã quan tâm đến bé."
  ),
];

export async function seedComments() {
  assertContentSeedTarget();

  await Comment.init();

  const inserted =
    await mongoose.connection.transaction(
      async (session) => {
        let count = 0;

        for (const fixture of commentSeedFixtures) {
          const existing =
            await Comment.findById(
              fixture._id
            ).session(session);

          if (existing) {
            const valid =
              String(existing.postId) === fixture.postId &&
              String(existing.authorId) === fixture.authorId &&
              String(existing.parentId ?? "") ===
                String(fixture.parentId ?? "") &&
              String(existing.replyToUserId ?? "") ===
                String(fixture.replyToUserId ?? "");

            if (!valid) {
              throw new Error(
                "Comment seed trùng với dữ liệu khác."
              );
            }

            continue;
          }

          const post = await Post.exists({
            _id: fixture.postId,
            deletedAt: null,
          }).session(session);

          if (!post) {
            throw new Error(
              "Không tìm thấy bài đăng của bình luận seed."
            );
          }

          const author = await User.exists({
            _id: fixture.authorId,
            deletedAt: null,
          }).session(session);

          if (!author) {
            throw new Error(
              "Không tìm thấy người viết bình luận seed."
            );
          }

          if (fixture.parentId) {
            const parent = await Comment.findOne({
              _id: fixture.parentId,
              postId: fixture.postId,
              parentId: null,
            }).session(session);

            if (
              !parent ||
              String(parent.authorId) !==
                fixture.replyToUserId
            ) {
              throw new Error(
                "Bình luận phản hồi không hợp lệ."
              );
            }
          }

          await new Comment(fixture).save({
            session,
          });

          count++;
        }

        return count;
      }
    );

  return {
    total: commentSeedFixtures.length,
    inserted,
  };
}