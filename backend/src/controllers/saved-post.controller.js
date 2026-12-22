/**
 * PawHome - SavedPost Controller
 * Contract v1.4, TV1-09 (Uy).
 */

const OBJECT_ID = /^[0-9a-fA-F]{24}$/;

export function createSavedPostController({
  savedPostService,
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
    typeof savedPostService?.listSavedPosts !== "function" ||
    typeof savedPostService?.getSavedPostStatus !== "function" ||
    typeof savedPostService?.savePost !== "function" ||
    typeof savedPostService?.unsavePost !== "function"
  ) {
    throw new TypeError("SavedPost service is required.");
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

  // GET /api/saved-posts
  async function list(req, res, next) {
    try {
      const userId = requireActor(req);
      const data = await savedPostService.listSavedPosts(
        userId,
        req.query,
      );

      return success(res, data);
    } catch (error) {
      return next(error);
    }
  }

  // GET /api/saved-posts/:postId
  async function getStatus(req, res, next) {
    try {
      const userId = requireActor(req);
      const data = await savedPostService.getSavedPostStatus(
        userId,
        req.params.postId,
      );

      return success(res, data);
    } catch (error) {
      return next(error);
    }
  }

  // POST /api/saved-posts/:postId
  async function save(req, res, next) {
    try {
      const userId = requireActor(req);
      const { data, created } = await savedPostService.savePost(
        userId,
        req.params.postId,
        req.body,
      );

      // New link: 201. Idempotent repeated save: 200.
      // Internal created metadata is not part of the API DTO.
      return success(
        res,
        data,
        "Đã lưu bài đăng.",
        created ? 201 : 200,
      );
    } catch (error) {
      return next(error);
    }
  }

  // DELETE /api/saved-posts/:postId
  async function remove(req, res, next) {
    try {
      const userId = requireActor(req);
      const data = await savedPostService.unsavePost(
        userId,
        req.params.postId,
        req.body,
      );

      return success(
        res,
        data,
        "Đã bỏ lưu bài đăng.",
      );
    } catch (error) {
      return next(error);
    }
  }

  return {
    list,
    getStatus,
    save,
    remove,
  };
}
