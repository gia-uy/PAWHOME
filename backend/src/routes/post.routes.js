import { Router } from "express";

import {
  createPublicPostController,
  createOwnerPostController,
  createPostMutationController,
} from "../controllers/post.controller.js";

export function createPublicPostRouter(dependencies) {
    const router = Router();

    const controller =
        createPublicPostController(dependencies);

    router.get("/", controller.getPosts);

router.get("/:id/matches", controller.getPostMatches);

router.get("/:id", controller.getPostById);

    return router;
}

export function createPostRouter({
  requireAuth,
  publicDependencies,
  ownerDependencies,
  mutationDependencies,
} = {}) {
    if (typeof requireAuth !== "function") {
        throw new TypeError(
            "requireAuth middleware is required."
        );
    }

    const router = Router();

    const ownerController =
        createOwnerPostController(ownerDependencies);

    function privateNoStore(req, res, next) {
        res.set("Cache-Control", "private, no-store");

        next();
    }

    router.get(
        "/mine",
        privateNoStore,
        requireAuth,
        ownerController.getMine
    );

    router.get(
        "/mine/:id",
        privateNoStore,
        requireAuth,
        ownerController.getMineById
    );

    if (mutationDependencies !== undefined) {
  const mutationController =
    createPostMutationController(mutationDependencies);

  // POST /api/posts
  router.post(
    "/",
    privateNoStore,
    requireAuth,
    mutationController.create
  );

  // PATCH /api/posts/:id
  router.patch(
    "/:id",
    privateNoStore,
    requireAuth,
    mutationController.update
  );

  // PATCH /api/posts/:id/status
router.patch(
  "/:id/status",
  privateNoStore,
  requireAuth,
  mutationController.updateStatus
);

  // DELETE /api/posts/:id
  router.delete(
    "/:id",
    privateNoStore,
    requireAuth,
    mutationController.remove
  );
}

    router.use(
        createPublicPostRouter(publicDependencies)
    );

    return router;
}

export default createPublicPostRouter();