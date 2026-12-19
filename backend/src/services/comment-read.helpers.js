
/**
 * PawHome - Comment read and DTO helpers
 * Contract v1.4, TV1-08 (Uy).
 */

// Count all existing replies belonging to the same root and post.
export function rootReplyCountStages() {
  return [
    {
      $lookup: {
        from: "comments",
        let: {
          rootId: "$_id",
          postId: "$postId",
        },
        pipeline: [
          {
            $match: {
              $expr: {
                $and: [
                  { $eq: ["$parentId", "$$rootId"] },
                  { $eq: ["$postId", "$$postId"] },
                ],
              },
            },
          },
          {
            $count: "count",
          },
        ],
        as: "_replyCountRows",
      },
    },
    {
      $set: {
        _replyCount: {
          $ifNull: [
            { $arrayElemAt: ["$_replyCountRows.count", 0] },
            0,
          ],
        },
      },
    },
    {
      $unset: "_replyCountRows",
    },
  ];
}

// Join only the public information needed by UserMini.
function publicUserLookup(field, alias) {
  return {
    $lookup: {
      from: "users",
      let: {
        userId: `$${field}`,
      },
      pipeline: [
        {
          $match: {
            $expr: {
              $eq: ["$_id", "$$userId"],
            },
          },
        },
        {
          $project: {
            _id: 1,
            name: 1,
            avatarId: 1,
          },
        },
        {
          $lookup: {
            from: "uploads",
            let: {
              avatarId: "$avatarId",
              userId: "$_id",
            },
            pipeline: [
              {
                $match: {
                  purpose: "avatar",
                  status: "attached",
                  url: { $type: "string", $ne: "" },
                  $expr: {
                    $and: [
                      { $eq: ["$_id", "$$avatarId"] },
                      { $eq: ["$uploadedBy", "$$userId"] },
                    ],
                  },
                },
              },
              {
                $project: {
                  _id: 0,
                  url: 1,
                },
              },
            ],
            as: "_avatar",
          },
        },
        {
          $project: {
            _id: 1,
            name: 1,
            avatarUrl: {
              $ifNull: [
                { $arrayElemAt: ["$_avatar.url", 0] },
                null,
              ],
            },
          },
        },
      ],
      as: alias,
    },
  };
}

// Join author and reply target without reading private user fields.
export function commentUserJoinStages() {
  return [
    publicUserLookup("authorId", "_author"),
    publicUserLookup("replyToUserId", "_replyToUser"),
  ];
}

function toUserMini(user, expectedId, label) {
  if (
    !user ||
    String(user._id) !== String(expectedId) ||
    typeof user.name !== "string"
  ) {
    throw new Error(
      `Comment ${label} reference is invalid`,
    );
  }

  return {
    _id: String(user._id),
    name: user.name,
    avatarUrl:
      typeof user.avatarUrl === "string" &&
      user.avatarUrl.trim()
        ? user.avatarUrl
        : null,
  };
}

// Convert a MongoDB row to the public Comment DTO.
export function toCommentDto(row) {
  const parentId =
    row.parentId == null
      ? null
      : String(row.parentId);

  const replyCount =
    parentId === null
      ? row._replyCount ?? 0
      : 0;

  const createdAt = new Date(row.createdAt).toISOString();
  const updatedAt = new Date(row.updatedAt).toISOString();

  const replyToUserId =
    row.replyToUserId == null
      ? null
      : String(row.replyToUserId);

  return {
    _id: String(row._id),
    postId: String(row.postId),
    authorId: String(row.authorId),

    author: toUserMini(
      row._author?.[0],
      row.authorId,
      "author",
    ),

    content: row.content,
    parentId,
    replyToUserId,

    replyToUser:
      replyToUserId === null
        ? null
        : toUserMini(
            row._replyToUser?.[0],
            replyToUserId,
            "replyToUser",
          ),

    replyCount,
    isEdited: Date.parse(updatedAt) > Date.parse(createdAt),
    createdAt,
    updatedAt,
  };
}
