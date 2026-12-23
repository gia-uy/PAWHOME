import { AppError } from "../utils/appError.js";
import { success } from "../utils/response.js";

import {
  validateCommentId,
  validateAdminCommentListQuery,
} from "../validators/comment.validator.js";

import {
  createAdminCommentReadService,
} from "../services/admin-comment.service.js";

import {
  createCommentMutationService,
} from "../services/comment.service.js";

export function createAdminCommentController({
  readService = createAdminCommentReadService(),

  mutationService = createCommentMutationService({
    AppError,
  }),
} = {}) {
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

  // GET /api/admin/comments
  async function list(req, res, next) {
    try {
      const query = requireValid(
        validateAdminCommentListQuery(req.query)
      );

      const data =
        await readService.listAdminComments(query);

      return success(res, data);
    } catch (error) {
      next(error);
    }
  }

  // DELETE /api/admin/comments/:id
  async function remove(req, res, next) {
    try {
      const { commentId } = requireValid(
        validateCommentId(req.params.id)
      );

      const data =
        await mutationService.deleteCommentByAdmin(
          req.user.id,
          commentId
        );

      return success(
        res,
        data,
        "Xóa bình luận thành công."
      );
    } catch (error) {
      next(error);
    }
  }

  return {
    list,
    remove,
  };
}