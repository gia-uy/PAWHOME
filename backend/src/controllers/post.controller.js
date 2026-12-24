import {
    validatePostListQuery,
    validateOwnerPostListQuery,
} from "../validators/post.validator.js";

import {
  getPublicPostMatches,
} from "../services/post-matching.service.js";

import {
    listPublicPosts,
    getPublicPostById,
    listOwnerPosts,
    getOwnerPostById,
} from "../services/post.service.js";

const OBJECT_ID = /^[0-9a-fA-F]{24}$/;

// Response thành công
function success(res, data) {
  return res.status(200).json({
    success: true,
    data,
    message: "Thành công",
  });
}

// Lỗi dữ liệu không hợp lệ
function validationError(res, errors) {
  return res.status(400).json({
    success: false,
    data: null,
    message: "Dữ liệu không hợp lệ",
    code: "VALIDATION_ERROR",
    errors,
  });
}

// Không tìm thấy bài đăng
function notFound(res) {
  return res.status(404).json({
    success: false,
    data: null,
    message: "Không tìm thấy bài đăng",
    code: "NOT_FOUND",
  });
}

// Lỗi hệ thống
function internalError(res) {
  console.error("[posts] Public read failed.");

  return res.status(500).json({
    success: false,
    data: null,
    message: "Không thể tải bài đăng. Vui lòng thử lại.",
    code: "INTERNAL_ERROR",
  });
}

export function createPublicPostController({
  listPosts = listPublicPosts,
  getPost = getPublicPostById,
  getMatches = getPublicPostMatches,
} = {}) {

  // GET /api/posts
  async function getPosts(req, res) {
    try {
      const result = validatePostListQuery(req.query);

      if (!result.valid) {
        return validationError(res, result.errors);
      }

      const data = await listPosts(result.data);

      return success(res, data);

    } catch {
      return internalError(res);
    }
  }

  // GET /api/posts/:id
  async function getPostById(req, res) {
    const { id } = req.params;

    if (
      typeof id !== "string" ||
      !OBJECT_ID.test(id)
    ) {
      return validationError(res, [
        {
          field: "id",
          message: "ID bài đăng không hợp lệ.",
        },
      ]);
    }

    try {
      const post = await getPost(id);

      if (!post) {
        return notFound(res);
      }

      return success(res, post);

    } catch {
      return internalError(res);
    }
  }

  // GET /api/posts/:id/matches
async function getPostMatches(req, res) {
  res.set("Cache-Control", "no-store");

  const { id } = req.params;

  if (
    typeof id !== "string" ||
    !OBJECT_ID.test(id)
  ) {
    return validationError(res, [{
      field: "id",
      message: "ID bài đăng không hợp lệ.",
    }]);
  }

  try {
    const data = await getMatches(id);

    if (!data) {
      return res.status(404).json({
        success: false,
        data: null,
        message: "Không tìm thấy bài đăng.",
        code: "NOT_FOUND",
        errors: [],
      });
    }

    return success(res, data);
  } catch {
    console.error("[posts] Matching failed.");

    return res.status(500).json({
      success: false,
      data: null,
      message:
        "Không thể tải gợi ý tương đồng. Vui lòng thử lại.",
      code: "INTERNAL_ERROR",
      errors: [],
    });
  }
}

return {
  getPosts,
  getPostById,
  getPostMatches,
};
}
function getOwnerId(req, res) {
    const user = req.user;

    if (
        !user ||
        typeof user.id !== "string" ||
        !OBJECT_ID.test(user.id)
    ) {
        res.status(401).json({
            success: false,
            data: null,
            code: "UNAUTHORIZED",
            message: "Vui lòng đăng nhập.",
        });

        return null;
    }

    if (!["user", "admin"].includes(user.role)) {
        res.status(403).json({
            success: false,
            data: null,
            code: "FORBIDDEN",
            message: "Bạn không có quyền thực hiện.",
        });

        return null;
    }

    return user.id;
}

function ownerInternalError(res) {
    console.error("[posts] Owner read failed.");

    return res.status(500).json({
        success: false,
        data: null,
        code: "INTERNAL_ERROR",
        message: "Không thể tải bài đăng của bạn.",
    });
}

export function createOwnerPostController({
    listPosts = listOwnerPosts,
    getPost = getOwnerPostById,
} = {}) {

    // GET /api/posts/mine
    async function getMine(req, res) {
        const authorId = getOwnerId(req, res);

        if (!authorId) {
            return;
        }

        try {
            const validation =
                validateOwnerPostListQuery(req.query);

            if (!validation.valid) {
                return validationError(
                    res,
                    validation.errors
                );
            }

            const data = await listPosts(
                authorId,
                validation.data
            );

            return success(res, data);

        } catch {
            return ownerInternalError(res);
        }
    }

    // GET /api/posts/mine/:id
    async function getMineById(req, res) {
        const authorId = getOwnerId(req, res);

        if (!authorId) {
            return;
        }

        const { id } = req.params;

        if (
            typeof id !== "string" ||
            !OBJECT_ID.test(id)
        ) {
            return validationError(res, [
                {
                    field: "id",
                    message: "ID bài đăng không hợp lệ.",
                },
            ]);
        }

        try {
            const post = await getPost(authorId, id);

            if (!post) {
                return notFound(res);
            }

            return success(res, post);

        } catch {
            return ownerInternalError(res);
        }
    }

    return {
        getMine,
        getMineById,
    };
}

export function createPostMutationController({
  createPost,
  updatePost,
  deletePost,
  updatePostStatus,
} = {}) {
  if (
    typeof createPost !== "function" ||
    typeof updatePost !== "function" ||
    typeof deletePost !== "function" ||
    typeof updatePostStatus !== "function"
  ) {
    throw new TypeError("Post mutation services are required.");
  }

  // POST /api/posts
  async function create(req, res, next) {
    const ownerId = getOwnerId(req, res);

    if (!ownerId) {
      return;
    }

    try {
      const data = await createPost(ownerId, req.body);

      return res.status(201).json({
        success: true,
        data,
        message: "Tạo bài đăng thành công.",
      });
    } catch (error) {
      return next(error);
    }
  }

  // PATCH /api/posts/:id
  async function update(req, res, next) {
    const ownerId = getOwnerId(req, res);

    if (!ownerId) {
      return;
    }

    const { id } = req.params;

    if (
      typeof id !== "string" ||
      !OBJECT_ID.test(id)
    ) {
      return validationError(res, [{
        field: "id",
        message: "ID bài đăng không hợp lệ.",
      }]);
    }

    try {
      const data = await updatePost(
        ownerId,
        id,
        req.body
      );

      return success(res, data);
    } catch (error) {
      return next(error);
    }
  }

  // DELETE /api/posts/:id
  async function remove(req, res, next) {
    const ownerId = getOwnerId(req, res);

    if (!ownerId) {
      return;
    }

    const { id } = req.params;

    if (
      typeof id !== "string" ||
      !OBJECT_ID.test(id)
    ) {
      return validationError(res, [{
        field: "id",
        message: "ID bài đăng không hợp lệ.",
      }]);
    }

    try {
      const data = await deletePost(ownerId, id);

      return success(res, data);
    } catch (error) {
      return next(error);
    }
  }

  // PATCH /api/posts/:id/status
async function updateStatus(req, res, next) {
  const ownerId = getOwnerId(req, res);

  if (!ownerId) {
    return;
  }

  const { id } = req.params;

  if (
    typeof id !== "string" ||
    !OBJECT_ID.test(id)
  ) {
    return validationError(res, [{
      field: "id",
      message: "ID bài đăng không hợp lệ.",
    }]);
  }

  try {
    const data = await updatePostStatus(
      ownerId,
      id,
      req.body
    );

    return success(res, data);
  } catch (error) {
    return next(error);
  }
}

return {
  create,
  update,
  remove,
  updateStatus,
};
}