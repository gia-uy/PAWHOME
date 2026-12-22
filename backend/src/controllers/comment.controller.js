
/**
 * PawHome - Comment Controller
 * Contract v1.4, TV1-08 (Uy).
 */

const OBJECT_ID = /^[0-9a-fA-F]{24}$/;

export function createCommentController({
  publicService,
  mutationService,
  AppError,
  success,
} = {}) {
  if (
    typeof AppError !== "function" ||
    typeof success !== "function"
  ) {
    throw new TypeError(
      "Shared AppError and success helper are required.",
    );
  }

  if (
    typeof publicService?.listRootComments !== "function" ||
    typeof publicService?.listReplies !== "function" ||
    typeof mutationService?.createComment !== "function" ||
    typeof mutationService?.updateComment !== "function" ||
    typeof mutationService?.deleteComment !== "function"
  ) {
    throw new TypeError("Comment services are required.");
  }

  function requireActor(req) {
    const user = req.user;

    if (
      !user ||
      typeof user.id !== "string" ||
      !OBJECT_ID.test(user.id)
    ) {
      throw new AppError(
        401,
        "UNAUTHORIZED",
        "Vui lòng đăng nhập.",
      );
    }

    if (!["user", "admin"].includes(user.role)) {
      throw new AppError(
        403,
        "FORBIDDEN",
        "Bạn không có quyền thực hiện.",
      );
    }

    return user.id;
  }

  // GET /api/posts/:id/comments
  async function listRoots(req, res, next) {
    try {
      const data = await publicService.listRootComments(
        req.params.id,
        req.query,
      );

      return success(res, data);
    } catch (error) {
      return next(error);
    }
  }

  // GET /api/comments/:id/replies
  async function listReplies(req, res, next) {
    try {
      const data = await publicService.listReplies(
        req.params.id,
        req.query,
      );

      return success(res, data);
    } catch (error) {
      return next(error);
    }
  }

  // POST /api/posts/:id/comments
  async function create(req, res, next) {
    try {
      const authorId = requireActor(req);

      const data = await mutationService.createComment(
        authorId,
        req.params.id,
        req.body,
      );

      return success(
        res,
        data,
        "Bình luận thành công.",
        201,
      );
    } catch (error) {
      return next(error);
    }
  }

  // PATCH /api/comments/:id
  async function update(req, res, next) {
    try {
      const authorId = requireActor(req);

      const data = await mutationService.updateComment(
        authorId,
        req.params.id,
        req.body,
      );

      return success(
        res,
        data,
        "Cập nhật bình luận thành công.",
      );
    } catch (error) {
      return next(error);
    }
  }

  // DELETE /api/comments/:id
  async function remove(req, res, next) {
    try {
      const authorId = requireActor(req);

      const data = await mutationService.deleteComment(
        authorId,
        req.params.id,
      );

      return success(
        res,
        data,
        "Xóa bình luận thành công.",
      );
    } catch (error) {
      return next(error);
    }
  }

  return {
    listRoots,
    listReplies,
    create,
    update,
    remove,
  };
}
