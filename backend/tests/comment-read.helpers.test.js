
import test from "node:test";
import assert from "node:assert/strict";

import {
  commentUserJoinStages,
  rootReplyCountStages,
  toCommentDto,
} from "../src/services/comment-read.helpers.js";

const createdAt = "2026-12-19T08:00:00.000Z";
const updatedAt = "2026-12-19T08:30:00.000Z";

function createRow(overrides = {}) {
  return {
    _id: "507f1f77bcf86cd799439011",
    postId: "507f1f77bcf86cd799439012",
    authorId: "507f1f77bcf86cd799439013",
    content: "Mong bé sớm về nhà!",
    parentId: null,
    replyToUserId: null,
    createdAt,
    updatedAt: createdAt,
    _replyCount: 2,

    _author: [
      {
        _id: "507f1f77bcf86cd799439013",
        name: "Ngọc Hà",
        avatarUrl: null,
        email: "private@example.com",
        passwordHash: "private-hash",
      },
    ],

    _replyToUser: [],

    ...overrides,
  };
}

test("maps a valid root comment to public DTO", () => {
  const dto = toCommentDto(createRow());

  assert.equal(dto.content, "Mong bé sớm về nhà!");
  assert.equal(dto.parentId, null);
  assert.equal(dto.replyCount, 2);
  assert.equal(Object.hasOwn(dto, "isDeleted"), false);
  assert.equal(dto.isEdited, false);
  assert.equal(dto.replyToUser, null);

  assert.deepEqual(dto.author, {
    _id: "507f1f77bcf86cd799439013",
    name: "Ngọc Hà",
    avatarUrl: null,
  });
});

test("maps a reply with its reply target", () => {
  const targetId = "507f1f77bcf86cd799439014";

  const dto = toCommentDto(
    createRow({
      parentId: "507f1f77bcf86cd799439015",
      replyToUserId: targetId,
      _replyToUser: [
        {
          _id: targetId,
          name: "Gia Uy",
          avatarUrl: null,
        },
      ],
    }),
  );

  assert.equal(
    dto.parentId,
    "507f1f77bcf86cd799439015",
  );

  assert.equal(dto.replyToUserId, targetId);
  assert.equal(dto.replyToUser.name, "Gia Uy");
  assert.equal(dto.replyCount, 0);
});

test("marks an edited comment", () => {
  const dto = toCommentDto(
    createRow({ updatedAt }),
  );

  assert.equal(dto.isEdited, true);
  assert.equal(Object.hasOwn(dto, "isDeleted"), false);
});

test("maps a public avatar URL", () => {
  const row = createRow();

  row._author[0].avatarUrl =
    "https://example.com/avatar.webp";

  const dto = toCommentDto(row);

  assert.equal(
    dto.author.avatarUrl,
    "https://example.com/avatar.webp",
  );
});

test("does not expose private fields in public DTO", () => {
  const dto = toCommentDto(
    createRow({
      __v: 0,
      internalField: "private",
    }),
  );

  assert.equal(Object.hasOwn(dto, "__v"), false);
  assert.equal(Object.hasOwn(dto, "deletedAt"), false);
  assert.equal(Object.hasOwn(dto, "internalField"), false);
  assert.equal(Object.hasOwn(dto.author, "email"), false);
  assert.equal(
    Object.hasOwn(dto.author, "passwordHash"),
    false,
  );
});

test("maps a root without replies to zero replyCount", () => {
  const dto = toCommentDto(createRow({ _replyCount: undefined }));

  assert.equal(dto.replyCount, 0);
  assert.equal(dto.authorId, "507f1f77bcf86cd799439013");
  assert.equal(dto.content, "Mong bé sớm về nhà!");
});

test("returns exactly the public Comment DTO fields", () => {
  const dto = toCommentDto(createRow());

  assert.deepEqual(Object.keys(dto).sort(), [
    "_id", "postId", "authorId", "author", "content",
    "parentId", "replyToUserId", "replyToUser", "replyCount",
    "isEdited", "createdAt", "updatedAt",
  ].sort());
});

test("rejects a comment with an invalid author reference", () => {
  assert.throws(
    () => toCommentDto(createRow({ _author: [] })),
    /author reference is invalid/,
  );
});

test("rejects a reply with an invalid reply target", () => {
  assert.throws(
    () =>
      toCommentDto(
        createRow({
          parentId: "507f1f77bcf86cd799439015",
          replyToUserId: "507f1f77bcf86cd799439014",
          _replyToUser: [],
        }),
      ),
    /replyToUser reference is invalid/,
  );
});

test("counts all existing replies from the same post and root", () => {
  const stages = rootReplyCountStages();
  const lookup = stages[0].$lookup;

  assert.equal(lookup.from, "comments");

  assert.deepEqual(lookup.pipeline[0].$match, {
    $expr: {
      $and: [
        { $eq: ["$parentId", "$$rootId"] },
        { $eq: ["$postId", "$$postId"] },
      ],
    },
  });
});

test("uses public user lookups and validates avatar ownership", () => {
  const stages = commentUserJoinStages();

  assert.equal(stages.length, 2);
  assert.equal(stages[0].$lookup.let.userId, "$authorId");
  assert.equal(stages[1].$lookup.let.userId, "$replyToUserId");

  for (const stage of stages) {
    const lookup = stage.$lookup;

    assert.equal(lookup.from, "users");

    assert.deepEqual(
      lookup.pipeline[1].$project,
      {
        _id: 1,
        name: 1,
        avatarId: 1,
      },
    );

    const avatarLookup =
      lookup.pipeline[2].$lookup;

    assert.equal(avatarLookup.from, "uploads");

    const match =
      avatarLookup.pipeline[0].$match;

    assert.equal(match.purpose, "avatar");
    assert.equal(match.status, "attached");

    assert.deepEqual(match.$expr.$and, [
      { $eq: ["$_id", "$$avatarId"] },
      { $eq: ["$uploadedBy", "$$userId"] },
    ]);
  }
});
