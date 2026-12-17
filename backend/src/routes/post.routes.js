import { Router } from "express";

import {
  createPublicPostController,
} from "../controllers/post.controller.js";

export function createPublicPostRouter(dependencies) {
  const router = Router();

  const controller =
    createPublicPostController(dependencies);

  // GET /api/posts
  router.get("/", controller.getPosts);

  // GET /api/posts/:id
  router.get("/:id", controller.getPostById);

  return router;
}

export default createPublicPostRouter();