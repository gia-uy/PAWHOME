import { AppError } from "../utils/appError.js";
import { success } from "../utils/response.js";

import {
  validateAdminPostListQuery,
  validateAdminPostVisibility,
} from "../validators/post.validator.js";

import {
  createAdminPostApiService,
} from "../services/admin-post.service.js";

export function createAdminPostController({
  service = createAdminPostApiService(),
} = {}) {
  function validateId(id) {
    if (
      typeof id !== "string" ||
      !/^[a-fA-F0-9]{24}$/.test(id)
    ) {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        "ID bài đăng không hợp lệ.",
        [{
          field: "id",
          message: "ID bài đăng không hợp lệ.",
        }]
      );
    }
  }

  function requireValid(result) {
    if (!result.valid) {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        "Dữ liệu không hợp lệ.",
        result.errors
      );
    }

    return result.data;
  }

  // GET /api/admin/posts
  async function list(req, res, next) {
    try {
      const query = requireValid(
        validateAdminPostListQuery(req.query)
      );

      const data = await service.listAdminPosts(query);

      return success(res, data);
    } catch (error) {
      next(error);
    }
  }

  // PATCH /api/admin/posts/:id/visibility
  async function updateVisibility(req, res, next) {
    try {
      validateId(req.params.id);

      const body = requireValid(
        validateAdminPostVisibility(req.body)
      );

      const data = await service.updateVisibility({
        postId: req.params.id,
        isHidden: body.isHidden,
        actorId: req.user.id,
      });

      return success(res, data, "Cập nhật hiển thị thành công.");
    } catch (error) {
      next(error);
    }
  }

  // DELETE /api/admin/posts/:id
  async function remove(req, res, next) {
    try {
      validateId(req.params.id);

      const data = await service.deletePost({
        postId: req.params.id,
        actorId: req.user.id,
      });

      return success(res, data, "Xóa bài đăng thành công.");
    } catch (error) {
      next(error);
    }
  }

  return {
    list,
    updateVisibility,
    remove,
  };
}