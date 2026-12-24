/**
 * PawHome - Upload seed
 * TV1 - Uy
 */

import { readFile } from "node:fs/promises";

import Post from "../models/Post.js";
import Upload from "../models/Upload.js";
import { User } from "../models/user.model.js";

import {
  uploadCloudinaryImage,
  destroyCloudinaryImage,
} from "../services/cloudinary.service.js";

import {
  assertContentSeedTarget,
  postSeedFixtures,
  uploadSeedFixtures,
} from "./content-fixtures.js";

export async function seedUploads() {
  assertContentSeedTarget();

  let inserted = 0;

  // Kiểm tra bài seed cũ trước khi tạo thêm ảnh.
  // Không tự ghi đè hoặc xóa dữ liệu đã tồn tại.
  for (const fixture of postSeedFixtures) {
    const existing = await Post.findById(
      fixture.postId
    ).select("authorId type imageIds");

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
          "Bài seed cũ có dữ liệu hoặc danh sách ảnh khác. " +
          "Hãy kiểm thử bộ seed mới trên DB integration sạch."
        );
      }
    }
  }

  // Xác nhận các tài khoản chủ ảnh đã được seed.
  const ownerIds = [
    ...new Set(
      uploadSeedFixtures.map(
        fixture => fixture.authorId
      )
    ),
  ];

  for (const ownerId of ownerIds) {
    const owner = await User.exists({
      _id: ownerId,
      role: "user",
      deletedAt: null,
      isLocked: false,
      isEmailVerified: true,
    });

    if (!owner) {
      throw new Error(
        `Thiếu tài khoản seed: ${ownerId}`
      );
    }
  }

  // Upload toàn bộ ảnh, kể cả ảnh bổ sung.
  for (const fixture of uploadSeedFixtures) {
    const existing = await Upload.findById(
      fixture.uploadId
    );

    if (existing) {
      const valid =
        String(existing.uploadedBy) ===
          fixture.authorId &&
        existing.purpose === "post" &&
        ["pending", "attached"].includes(
          existing.status
        ) &&
        Boolean(existing.publicId) &&
        Boolean(existing.url);

      if (!valid) {
        throw new Error(
          "Upload seed trùng dữ liệu hoặc không còn hợp lệ."
        );
      }

      continue;
    }

    const buffer = await readFile(
      new URL(
        `../../../frontend/public/images/pets/${fixture.image}`,
        import.meta.url
      )
    );

    // Tái sử dụng provider upload của TV1-07.
    const metadata = await uploadCloudinaryImage({
      buffer,
      purpose: "post",
    });

    try {
      await new Upload({
        _id: fixture.uploadId,
        uploadedBy: fixture.authorId,
        purpose: "post",
        status: "pending",
        ...metadata,
      }).save();

      inserted++;

      console.log(
        `Upload seed: ${fixture.image}`
      );
    } catch (error) {
      // Chỉ dọn ảnh vừa tạo nếu xác nhận
      // không có metadata tương ứng trong MongoDB.
      try {
        const saved = await Upload.exists({
          publicId: metadata.publicId,
        });

        if (!saved) {
          await destroyCloudinaryImage({
            publicId: metadata.publicId,
            purpose: "post",
          });
        }
      } catch {
        console.error(
          "[seed] Không thể xác nhận hoặc cleanup ảnh mới."
        );
      }

      throw error;
    }
  }

  return {
    total: uploadSeedFixtures.length,
    inserted,
  };
}