import { validatePostListQuery } from "../validators/post.validator.js";

import {
  listPublicPosts,
  getPublicPostById,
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

  return {
    getPosts,
    getPostById,
  };
}