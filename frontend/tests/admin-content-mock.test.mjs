import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

// Resolve alias cua mock files
const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    const aliases = {
      "@/mocks/posts.mock": "../src/mocks/posts.mock.ts",
      "@/mocks/comments.mock": "../src/mocks/comments.mock.ts",
    };

    if (aliases[specifier]) {
      return nextResolve(
        new URL(aliases[specifier], import.meta.url).href,
        context
      );
    }

    if (specifier === "./comments.mock") {
      return nextResolve("./comments.mock.ts", context);
    }

    return nextResolve(specifier, context);
  },
});

const { createAdminContentMockService } = await import(
  "../src/services/adminContentMockService.ts"
);

hooks.deregister();

const POST_ID = "300000000000000000000001";
const COMMENT_ID = "400000000000000000000001";

function createService() {
  return createAdminContentMockService({
    role: "admin",
    failure: "none",
  });
}

function unwrap(result) {
  assert.equal(result.success, true, result.message);
  return result.data;
}

async function readPosts(service, query = {}) {
  return unwrap(
    await service.listPosts({
      limit: 50,
      ...query,
    })
  );
}

async function readComments(service, query = {}) {
  return unwrap(
    await service.listComments({
      limit: 50,
      ...query,
    })
  );
}

async function findPost(service, postId) {
  const data = await readPosts(service);

  return data.items.find(
    (post) => post._id === postId
  );
}

// 1. Danh sach bai dang va phan trang
test("Mock posts exclude deleted records and paginate", async () => {
  const service = createService();

  const all = await readPosts(service);
  const first = await readPosts(service, {
    page: 1,
    limit: 5,
  });
  const second = await readPosts(service, {
    page: 2,
    limit: 5,
  });

  assert.equal(all.total, 13);
  assert.equal(first.items.length, 5);
  assert.equal(first.totalPages, 3);

  assert.ok(
    all.items.every((post) => post.deletedAt === null)
  );

  assert.deepEqual(first.items, all.items.slice(0, 5));
  assert.deepEqual(second.items, all.items.slice(5, 10));

  for (let i = 1; i < all.items.length; i++) {
    assert.ok(
      all.items[i - 1].createdAt >= all.items[i].createdAt
    );
  }
});

// 2. Tim kiem va loc bai dang
test("Mock posts support Vietnamese search and filters", async () => {
  const service = createService();

  const search = await readPosts(service, {
    keyword: "meo",
  });

  assert.ok(
    search.items.some((post) => post._id === POST_ID)
  );

  const hidden = await readPosts(service, {
    type: "adoption",
    status: "active",
    visibility: "hidden",
  });

  assert.ok(hidden.total > 0);

  assert.ok(
    hidden.items.every(
      (post) =>
        post.type === "adoption" &&
        post.status === "active" &&
        post.isHidden === true
    )
  );

  const visible = await readPosts(service, {
    visibility: "visible",
  });

  assert.ok(
    visible.items.every((post) => !post.isHidden)
  );
});

// 3. An va bo an bai dang
test("Mock post visibility is reversible and idempotent", async () => {
  const service = createService();

  const hidden = unwrap(
    await service.updatePostVisibility(
      POST_ID,
      { isHidden: true }
    )
  );

  assert.equal(hidden.isHidden, true);

  const repeated = unwrap(
    await service.updatePostVisibility(
      POST_ID,
      { isHidden: true }
    )
  );

  assert.equal(repeated.updatedAt, hidden.updatedAt);

  const visible = await readPosts(service, {
    visibility: "visible",
  });

  assert.ok(
    !visible.items.some((post) => post._id === POST_ID)
  );

  const restored = unwrap(
    await service.updatePostVisibility(
      POST_ID,
      { isHidden: false }
    )
  );

  assert.equal(restored.isHidden, false);
});

// 4. Xoa mem bai dang
test("Mock post deletion excludes post and remains idempotent", async () => {
  const service = createService();

  const before = await readPosts(service);

  const result = unwrap(
    await service.deletePost(POST_ID)
  );

  assert.deepEqual(result, {
    postId: POST_ID,
    deleted: true,
  });

  const after = await readPosts(service);

  assert.equal(after.total, before.total - 1);
  assert.ok(
    !after.items.some((post) => post._id === POST_ID)
  );

  const repeated = unwrap(
    await service.deletePost(POST_ID)
  );

  assert.deepEqual(repeated, result);

  const restore = await service.updatePostVisibility(
    POST_ID,
    { isHidden: false }
  );

  assert.equal(restore.code, "NOT_FOUND");
});

// 5. Tim kiem va loc binh luan
test("Mock comments support keyword, post and author filters", async () => {
  const service = createService();

  const all = await readComments(service);
  assert.equal(all.total, 8);

  const search = await readComments(service, {
    keyword: "vong co",
  });

  assert.ok(search.total > 0);

  const postComments = await readComments(service, {
    postId: POST_ID,
  });

  assert.ok(postComments.total > 0);

  assert.ok(
    postComments.items.every(
      (comment) => comment.postId === POST_ID
    )
  );

  const authorId = all.items[0].authorId;

  const authorComments = await readComments(service, {
    authorId,
  });

  assert.ok(authorComments.total > 0);

  assert.ok(
    authorComments.items.every(
      (comment) => comment.authorId === authorId
    )
  );
});

// 6. Xoa binh luan goc va tat ca replies
test("Mock root deletion cascades and updates post commentCount", async () => {
  const service = createService();

  const before = await readComments(service);

  const root = before.items.find(
    (comment) =>
      comment.parentId === null &&
      comment.replyCount > 0
  );

  assert.ok(root);

  const postBefore = await findPost(
    service,
    root.postId
  );

  const expectedRemoved = before.items.filter(
    (comment) =>
      comment._id === root._id ||
      (
        comment.postId === root.postId &&
        comment.parentId === root._id
      )
  );

  const result = unwrap(
    await service.deleteComment(root._id)
  );

  assert.equal(
    result.deletedCount,
    1 + root.replyCount
  );

  const after = await readComments(service);

  assert.equal(
    after.total,
    before.total - expectedRemoved.length
  );

  assert.deepEqual(
    after.items.map((comment) => comment._id),
    before.items
      .filter(
        (comment) =>
          !expectedRemoved.some(
            (removed) => removed._id === comment._id
          )
      )
      .map((comment) => comment._id)
  );

  const postAfter = await findPost(
    service,
    root.postId
  );

  assert.equal(
    postAfter.commentCount,
    postBefore.commentCount - result.deletedCount
  );

  const repeated = await service.deleteComment(root._id);
  assert.equal(repeated.code, "NOT_FOUND");
});

// 7. Xoa mot reply
test("Mock reply deletion preserves root and updates counts", async () => {
  const service = createService();

  const before = await readComments(service);

  const reply = before.items.find(
    (comment) => comment.parentId !== null
  );

  assert.ok(reply);

  const root = before.items.find(
    (comment) => comment._id === reply.parentId
  );

  assert.ok(root);

  const postBefore = await findPost(
    service,
    reply.postId
  );

  const result = unwrap(
    await service.deleteComment(reply._id)
  );

  assert.equal(result.deletedCount, 1);

  const after = await readComments(service);

  assert.equal(after.total, before.total - 1);

  assert.ok(
    !after.items.some(
      (comment) => comment._id === reply._id
    )
  );

  const rootAfter = after.items.find(
    (comment) => comment._id === root._id
  );

  assert.ok(rootAfter);

  assert.equal(
    rootAfter.replyCount,
    root.replyCount - 1
  );

  const postAfter = await findPost(
    service,
    reply.postId
  );

  assert.equal(
    postAfter.commentCount,
    postBefore.commentCount - 1
  );
});

// 8. Xoa root khong co reply
test("Mock root without replies deletes one record", async () => {
  const service = createService();

  const before = await readComments(service);

  const root = before.items.find(
    (comment) =>
      comment.parentId === null &&
      comment.replyCount === 0
  );

  assert.ok(root);

  const result = unwrap(
    await service.deleteComment(root._id)
  );

  assert.equal(result.deletedCount, 1);

  const after = await readComments(service);

  assert.equal(after.total, before.total - 1);
});

// 9. Validator
test("Mock rejects invalid filters and mutation inputs", async () => {
  const service = createService();

  const results = [
    await service.listPosts({ page: 0 }),
    await service.listPosts({ limit: 51 }),
    await service.listPosts({ type: "invalid" }),
    await service.listPosts({ visibility: "deleted" }),
    await service.listPosts({ status: "invalid" }),
    await service.listComments({ postId: "invalid" }),
    await service.listComments({ authorId: "invalid" }),
    await service.listComments({ limit: 0 }),
    await service.deletePost("invalid"),
    await service.deleteComment("invalid"),
    await service.updatePostVisibility(
      POST_ID,
      { isHidden: "true" }
    ),
  ];

  for (const result of results) {
    assert.equal(result.success, false);
    assert.equal(result.code, "VALIDATION_ERROR");
  }
});

// 10. Phan quyen
test("Mock rejects guest and non-admin operations", async () => {
  const cases = [
    ["guest", "UNAUTHORIZED"],
    ["user", "FORBIDDEN"],
  ];

  for (const [role, code] of cases) {
    const service = createAdminContentMockService({
      role,
      failure: "none",
    });

    const results = [
      await service.listPosts(),
      await service.listComments(),
      await service.deletePost(POST_ID),
      await service.deleteComment(COMMENT_ID),
      await service.updatePostVisibility(
        POST_ID,
        { isHidden: true }
      ),
    ];

    for (const result of results) {
      assert.equal(result.success, false);
      assert.equal(result.code, code);
      assert.equal(result.data, null);
    }
  }
});

// 11. Loi tai danh sach
test("Mock list failure can recover", async () => {
  const service = createAdminContentMockService({
    role: "admin",
    failure: "list",
  });

  const posts = await service.listPosts();
  const comments = await service.listComments();

  assert.equal(posts.code, "INTERNAL_ERROR");
  assert.equal(comments.code, "INTERNAL_ERROR");

  service.setScenario({
    role: "admin",
    failure: "none",
  });

  assert.equal(
    (await service.listPosts()).success,
    true
  );

  assert.equal(
    (await service.listComments()).success,
    true
  );
});

// 12. Loi mutation khong thay doi du lieu
test("Mock mutation failure preserves all records", async () => {
  const service = createService();

  const postsBefore = await readPosts(service);
  const commentsBefore = await readComments(service);

  service.setScenario({
    role: "admin",
    failure: "mutation",
  });

  const results = [
    await service.deletePost(POST_ID),
    await service.deleteComment(COMMENT_ID),
    await service.updatePostVisibility(
      POST_ID,
      { isHidden: true }
    ),
  ];

  for (const result of results) {
    assert.equal(result.code, "INTERNAL_ERROR");
  }

  assert.deepEqual(
    await readPosts(service),
    postsBefore
  );

  assert.deepEqual(
    await readComments(service),
    commentsBefore
  );
});

// 13. Request bi huy
test("Mock list respects aborted request signal", async () => {
  const service = createService();

  const controller = new AbortController();
  controller.abort();

  const posts = await service.listPosts(
    {},
    controller.signal
  );

  const comments = await service.listComments(
    {},
    controller.signal
  );

  assert.equal(posts.code, "NETWORK_ERROR");
  assert.equal(comments.code, "NETWORK_ERROR");
});

// 14. Moi mock service co du lieu rieng
test("Mock instances maintain isolated data", async () => {
  const first = createService();
  const second = createService();

  const postsBefore = await readPosts(second);
  const commentsBefore = await readComments(second);

  unwrap(await first.deletePost(POST_ID));
  unwrap(await first.deleteComment(COMMENT_ID));

  assert.deepEqual(
    await readPosts(second),
    postsBefore
  );

  assert.deepEqual(
    await readComments(second),
    commentsBefore
  );
});

// 15. Cam mock tren production
test("Admin content mock is disabled in production", () => {
  const previous = process.env.NODE_ENV;

  try {
    process.env.NODE_ENV = "production";

    assert.throws(
      () => createService(),
      /disabled in production/
    );
  } finally {
    if (previous === undefined) {
      delete process.env.NODE_ENV;
    } else {
      process.env.NODE_ENV = previous;
    }
  }
});