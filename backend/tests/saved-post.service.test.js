import test from "node:test";
import assert from "node:assert/strict";

import SavedPost from "../src/models/SavedPost.js";
import { createSavedPostService } from "../src/services/saved-post.service.js";
import { publicPostJoinStages } from "../src/services/post-read.helpers.js";

const id = (prefix, index) =>
  prefix + index.toString(16).padStart(23, "0");

const userA = id("1", 1);
const userB = id("1", 2);
const activePost = id("3", 1);
const completedPost = id("3", 2);
const hiddenPost = id("3", 3);
const deletedPost = id("3", 4);
const missingPost = id("3", 5);
const savedA = id("5", 1);
const savedB = id("5", 2);
const earlier = new Date("2026-12-17T00:00:00.000Z");
const later = new Date("2026-12-18T00:00:00.000Z");
const now = new Date("2026-12-19T00:00:00.000Z");

class TestAppError extends Error {
  constructor(status, code, message, errors) {
    super(message);
    Object.assign(this, { status, code, errors });
  }
}

function postRow(postId, overrides = {}) {
  const imageId = id("2", 1);

  return {
    _id: postId,
    authorId: userB,
    _author: [
      {
        _id: userB,
        name: "Gia Huy",
        email: "private@example.test",
        passwordHash: "private",
      },
    ],
    _avatar: [],
    _images: [{
      _id: imageId,
      url: "https://example.test/pet.jpg",
    }],
    _comments: [{ count: 3 }],
    imageIds: [imageId],
    type: "lost",
    title: "Tìm bé mèo thất lạc",
    species: "cat",
    gender: "unknown",
    colors: ["white"],
    description: "Mong mọi người hỗ trợ tìm bé.",
    city: "79",
    area: "26800",
    eventDate: earlier,
    status: "active",
    isHidden: false,
    deletedAt: null,
    createdAt: earlier,
    updatedAt: later,
    ...overrides,
  };
}

function link(_id, userId, postId, createdAt) {
  return { _id, userId, postId, createdAt };
}

function fixture({ initialLinks = [], writeError, concurrentLink } = {}) {
  const posts = new Map([
    [activePost, postRow(activePost)],
    [completedPost, postRow(completedPost, { status: "completed" })],
    [hiddenPost, postRow(hiddenPost, { isHidden: true })],
    [deletedPost, postRow(deletedPost, { deletedAt: now })],
  ]);

  const rows = initialLinks.map((row) => ({ ...row }));
  const calls = { aggregate: [], posts: [], exists: [], saves: [], deletes: [] };
  let serial = 100;

  function matchLink(filter) {
    return rows.find(
      (row) =>
        row.userId === String(filter.userId) &&
        row.postId === String(filter.postId),
    );
  }

  const exec = (work) => ({ exec: async () => work() });

  const SavedPostModel = {
    db: { readyState: 1 },

    aggregate(pipeline) {
      calls.aggregate.push(pipeline);

      return exec(() => {
        const owner = String(pipeline[0].$match.userId);
        const lookup = pipeline[1].$lookup;
        const visibility = lookup.pipeline[0].$match;

        assert.equal(lookup.from, "posts");
        assert.deepEqual(visibility.$expr, {
          $eq: ["$_id", "$$postId"],
        });
        assert.equal(visibility.isHidden, false);
        assert.equal(visibility.deletedAt, null);
        assert.equal(Object.hasOwn(visibility, "status"), false);
        assert.deepEqual(pipeline[2], { $unwind: "$_post" });

        const facet = pipeline[3].$facet;
        assert.deepEqual(facet.items[0], {
          $sort: { createdAt: -1, _id: -1 },
        });
        assert.deepEqual(facet.totals, [{ $count: "total" }]);

        const visible = rows
          .filter((row) => row.userId === owner)
          .filter((row) => {
            const post = posts.get(row.postId);
            return post?.isHidden === false && post.deletedAt === null;
          })
          .sort(
            (a, b) =>
              b.createdAt - a.createdAt ||
              b._id.localeCompare(a._id),
          );

        const skip = facet.items[1].$skip;
        const limit = facet.items[2].$limit;
        assert.deepEqual(facet.items[3].$replaceRoot.newRoot.$mergeObjects, [
          "$_post",
          { _savedId: "$_id", _savedCreatedAt: "$createdAt" },
        ]);
        assert.deepEqual(facet.items.slice(4), publicPostJoinStages());

        return [{
          items: visible.slice(skip, skip + limit).map((row) => ({
            ...posts.get(row.postId),
            _savedId: row._id,
            _savedCreatedAt: row.createdAt,
          })),
          totals: visible.length ? [{ total: visible.length }] : [],
        }];
      });
    },

    exists(filter) {
      calls.exists.push(filter);
      return exec(() => {
        const row = matchLink(filter);
        return row ? { _id: row._id } : null;
      });
    },

    updateOne(filter, update, options) {
      calls.saves.push({ filter, update, options });

      return exec(() => {
        if (writeError) {
          if (concurrentLink) rows.push({ ...concurrentLink });
          throw writeError;
        }

        if (matchLink(filter)) {
          return { acknowledged: true, matchedCount: 1, upsertedCount: 0 };
        }

        rows.push(
          link(
            id("5", serial++),
            String(filter.userId),
            String(filter.postId),
            now,
          ),
        );

        return { acknowledged: true, matchedCount: 0, upsertedCount: 1 };
      });
    },

    deleteOne(filter) {
      calls.deletes.push(filter);

      return exec(() => {
        const row = matchLink(filter);

        if (row) rows.splice(rows.indexOf(row), 1);

        return { acknowledged: true, deletedCount: row ? 1 : 0 };
      });
    },
  };

  const PostModel = {
    db: { readyState: 1 },
    exists(filter) {
      calls.posts.push(filter);

      return exec(() => {
        const post = posts.get(String(filter._id));

        return (
          post &&
          post.isHidden === filter.isHidden &&
          post.deletedAt === filter.deletedAt
        ) ? { _id: post._id } : null;
      });
    },
  };

  const service = createSavedPostService({
    SavedPostModel,
    PostModel,
    AppError: TestAppError,
  });

  return { service, rows, calls, posts, SavedPostModel, PostModel };
}

const isError = (status, code) =>
  (error) => error.status === status && error.code === code;

test("lists only the authenticated user's visible saved posts, including completed", async () => {
  const { service } = fixture({
    initialLinks: [
      link(savedA, userA, activePost, earlier),
      link(savedB, userA, completedPost, later),
      link(id("5", 3), userA, hiddenPost, now),
      link(id("5", 4), userA, deletedPost, now),
      link(id("5", 5), userA, missingPost, now),
      link(id("5", 6), userB, activePost, now),
    ],
  });

  const result = await service.listSavedPosts(userA);

  assert.equal(result.total, 2);
  assert.equal(result.page, 1);
  assert.equal(result.limit, 12);
  assert.equal(result.totalPages, 1);
  assert.deepEqual(result.items.map((item) => item._id), [savedB, savedA]);
  assert.equal(result.items[0].post._id, completedPost);
  assert.equal(result.items[0].post.status, "completed");
  assert.equal(result.items[0].createdAt, later.toISOString());
  assert.equal(result.items[0].post.createdAt, earlier.toISOString());
  assert.equal(result.items[0].post.commentCount, 3);
  assert.deepEqual(Object.keys(result.items[0]), ["_id", "post", "createdAt"]);
  assert.equal("email" in result.items[0].post.author, false);
  assert.equal("passwordHash" in result.items[0].post.author, false);
  assert.equal("isHidden" in result.items[0].post, false);
  assert.equal("deletedAt" in result.items[0].post, false);
});

test("paginates after filtering and gives correct totals for out-of-range pages", async () => {
  const { service } = fixture({
    initialLinks: [
      link(savedA, userA, activePost, earlier),
      link(savedB, userA, completedPost, later),
      link(id("5", 3), userA, hiddenPost, now),
    ],
  });

  const second = await service.listSavedPosts(userA, { page: "2", limit: "1" });
  assert.equal(second.items[0]._id, savedA);
  assert.equal(second.total, 2);
  assert.equal(second.totalPages, 2);

  assert.deepEqual(
    await service.listSavedPosts(userA, { page: 3, limit: 1 }),
    { items: [], page: 3, limit: 1, total: 2, totalPages: 2 },
  );
});

test("uses saved ID as the tie-breaker for equal saved timestamps", async () => {
  const { service } = fixture({
    initialLinks: [
      link(savedA, userA, activePost, later),
      link(savedB, userA, completedPost, later),
    ],
  });

  const result = await service.listSavedPosts(userA);
  assert.deepEqual(result.items.map((item) => item._id), [savedB, savedA]);
});

test("returns an empty page for an account without visible saved posts", async () => {
  const { service } = fixture({
    initialLinks: [
      link(savedA, userA, activePost, earlier),
      link(savedB, userB, hiddenPost, later),
    ],
  });

  assert.deepEqual(
    await service.listSavedPosts(userB),
    { items: [], page: 1, limit: 12, total: 0, totalPages: 0 },
  );
});

test("status is scoped to the current user and accepts completed posts", async () => {
  const { service } = fixture({
    initialLinks: [link(savedA, userA, completedPost, earlier)],
  });

  assert.deepEqual(
    await service.getSavedPostStatus(userA, completedPost),
    { postId: completedPost, isSaved: true },
  );

  assert.deepEqual(
    await service.getSavedPostStatus(userB, completedPost),
    { postId: completedPost, isSaved: false },
  );
});

test("saving an eligible post uses atomic upsert and repeated save preserves createdAt", async () => {
  const { service, calls, rows } = fixture();

  assert.deepEqual(
    await service.savePost(userA, activePost),
    { data: { postId: activePost, isSaved: true }, created: true },
  );

  const first = { ...rows[0] };
  assert.deepEqual(
    await service.savePost(userA, activePost, {}),
    { data: { postId: activePost, isSaved: true }, created: false },
  );

  assert.deepEqual(rows, [first]);

  for (const { filter, update, options } of calls.saves) {
    assert.equal(String(filter.userId), userA);
    assert.equal(String(filter.postId), activePost);
    assert.equal(Object.keys(filter).length, 2);
    assert.deepEqual(update, { $setOnInsert: filter });
    assert.deepEqual(options, { upsert: true });
  }
});

test("two users can save the same post independently", async () => {
  const { service, rows } = fixture();

  await service.savePost(userA, completedPost);
  await service.savePost(userB, completedPost);

  assert.equal(rows.length, 2);
  assert.equal((await service.listSavedPosts(userA)).total, 1);
  assert.equal((await service.listSavedPosts(userB)).total, 1);
});

test("cannot save or get saved status of hidden, deleted or nonexistent posts", async () => {
  const { service, calls } = fixture();

  for (const postId of [hiddenPost, deletedPost, missingPost]) {
    await assert.rejects(
      service.savePost(userA, postId),
      isError(404, "NOT_FOUND"),
    );
    await assert.rejects(
      service.getSavedPostStatus(userA, postId),
      isError(404, "NOT_FOUND"),
    );
  }

  assert.equal(calls.saves.length, 0);
  assert.equal(calls.exists.length, 0);
});

test("unsave is idempotent and deletes only the authenticated user's link, never the post", async () => {
  const { service, rows, posts, calls } = fixture({
    initialLinks: [
      link(savedA, userA, activePost, earlier),
      link(savedB, userB, activePost, later),
    ],
  });

  for (let i = 0; i < 2; i++) {
    assert.deepEqual(
      await service.unsavePost(userA, activePost),
      { postId: activePost, isSaved: false },
    );
  }

  assert.deepEqual(rows.map((row) => row._id), [savedB]);
  assert.ok(posts.has(activePost));
  assert.equal(calls.posts.length, 0);
  assert.ok(calls.deletes.every(
    (filter) =>
      String(filter.userId) === userA &&
      String(filter.postId) === activePost,
  ));
});

test("unsave allows cleanup of links to hidden, deleted or missing posts", async () => {
  const { service, rows } = fixture({
    initialLinks: [
      link(savedA, userA, hiddenPost, earlier),
      link(savedB, userA, deletedPost, earlier),
      link(id("5", 3), userA, missingPost, earlier),
    ],
  });

  for (const postId of [hiddenPost, deletedPost, missingPost]) {
    assert.deepEqual(
      await service.unsavePost(userA, postId),
      { postId, isSaved: false },
    );
  }

  assert.equal(rows.length, 0);
});

test("handles a duplicate-key race only when the exact saved link exists", async () => {
  const error = Object.assign(new Error("Duplicate key"), { code: 11000 });
  const { service } = fixture({
    writeError: error,
    concurrentLink: link(savedA, userA, activePost, now),
  });

  assert.deepEqual(
    await service.savePost(userA, activePost),
    { data: { postId: activePost, isSaved: true }, created: false },
  );

  const unrelated = fixture({
    writeError: error,
    concurrentLink: link(savedB, userB, activePost, now),
  });

  await assert.rejects(
    unrelated.service.savePost(userA, activePost),
    (caught) => caught === error,
  );
});

test("propagates unexpected database errors", async () => {
  const error = new Error("Write failed");
  const { service } = fixture({ writeError: error });

  await assert.rejects(service.savePost(userA, activePost), (caught) => caught === error);
});

test("all saved operations reject unauthenticated user IDs", async () => {
  const { service, calls } = fixture();

  for (const userId of [null, undefined, "invalid", 123]) {
    await assert.rejects(service.listSavedPosts(userId), isError(401, "UNAUTHORIZED"));
    await assert.rejects(service.getSavedPostStatus(userId, activePost), isError(401, "UNAUTHORIZED"));
    await assert.rejects(service.savePost(userId, activePost), isError(401, "UNAUTHORIZED"));
    await assert.rejects(service.unsavePost(userId, activePost), isError(401, "UNAUTHORIZED"));
  }

  assert.equal(Object.values(calls).flat().length, 0);
});

test("rejects invalid IDs, query, and client-supplied mutation fields before database operations", async () => {
  const { service, calls } = fixture();

  await assert.rejects(
    service.listSavedPosts(userA, { userId: userB }),
    isError(400, "VALIDATION_ERROR"),
  );

  await assert.rejects(
    service.getSavedPostStatus(userA, "invalid"),
    isError(400, "VALIDATION_ERROR"),
  );

  await assert.rejects(
    service.savePost(userA, "invalid"),
    isError(400, "VALIDATION_ERROR"),
  );

  await assert.rejects(
    service.unsavePost(userA, "invalid"),
    isError(400, "VALIDATION_ERROR"),
  );

  await assert.rejects(
    service.savePost(userA, activePost, { userId: userB }),
    isError(400, "VALIDATION_ERROR"),
  );

  await assert.rejects(
    service.unsavePost(userA, activePost, { userId: userB }),
    isError(400, "VALIDATION_ERROR"),
  );

  assert.equal(Object.values(calls).flat().length, 0);
});

test("requires shared AppError and an available database connection", async () => {
  assert.throws(() => createSavedPostService(), /AppError/);

  const { service, SavedPostModel } = fixture();
  SavedPostModel.db.readyState = 0;

  await assert.rejects(service.listSavedPosts(userA), /connection is not ready/);
  await assert.rejects(service.getSavedPostStatus(userA, activePost), /connection is not ready/);
  await assert.rejects(service.savePost(userA, activePost), /connection is not ready/);
  await assert.rejects(service.unsavePost(userA, activePost), /connection is not ready/);
});

test("Mongoose places createdAt in setOnInsert without updating saved timestamps", async () => {
  const original = SavedPost.collection.updateOne;
  let write;

  SavedPost.collection.updateOne = async (filter, update, options) => {
    write = { filter, update, options };
    return { acknowledged: true, matchedCount: 0, upsertedCount: 1 };
  };

  try {
    const key = { userId: userA, postId: activePost };
    await SavedPost.updateOne(
      key,
      { $setOnInsert: key },
      { upsert: true },
    ).exec();

    assert.equal(String(write.update.$setOnInsert.userId), userA);
    assert.equal(String(write.update.$setOnInsert.postId), activePost);
    assert.ok(write.update.$setOnInsert.createdAt instanceof Date);
    assert.equal(write.update.$setOnInsert.updatedAt, undefined);
    assert.equal(write.update.$set, undefined);
  } finally {
    SavedPost.collection.updateOne = original;
  }
});
