// TV1-04: Public Post query and DTO helpers

const VIETNAMESE_LETTERS = {
  a: "aàáảãạăằắẳẵặâầấẩẫậ",
  e: "eèéẻẽẹêềếểễệ",
  i: "iìíỉĩị",
  o: "oòóỏõọôồốổỗộơờớởỡợ",
  u: "uùúủũụưừứửữự",
  y: "yỳýỷỹỵ",
  d: "dđ",
};

const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Tìm kiếm tiếng Việt có dấu và không dấu
export function makeKeywordRegex(keyword) {
  const plain = keyword
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase();

  const pattern = [...plain]
    .map((char) => {
      const alternatives = VIETNAMESE_LETTERS[char];

      return alternatives
        ? `[${alternatives}]`
        : escapeRegex(char);
    })
    .join("");

  return new RegExp(pattern, "i");
}

// Điều kiện bài đăng công khai
export function publicVisibilityFilter() {
  return {
    isHidden: false,
    deletedAt: null,
  };
}

// Xây dựng bộ lọc truy vấn
export function buildPublicPostFilter(query) {
  const filter = publicVisibilityFilter();

  if (query.type) filter.type = query.type;
  if (query.species) filter.species = query.species;
  if (query.city) filter.city = query.city;
  if (query.area) filter.area = query.area;

  if ((query.status ?? "active") !== "all") {
    filter.status = query.status ?? "active";
  }

  if (query.keyword?.trim()) {
    const regex = makeKeywordRegex(query.keyword);

    filter.$or = [
      "title",
      "petName",
      "breed",
      "customSpecies",
      "characteristics",
      "description",
    ].map((field) => ({
      [field]: regex,
    }));
  }

  return filter;
}

// Sắp xếp bài đăng
export function publicPostSort(sort = "newest") {
  const direction = sort === "oldest" ? 1 : -1;

  return {
    createdAt: direction,
    _id: direction,
  };
}

// Lấy dữ liệu liên quan từ các collection
export function publicPostJoinStages() {
  return [
    {
      $lookup: {
        from: "users",
        let: { authorId: "$authorId" },
        pipeline: [
          {
            $match: {
              $expr: {
                $eq: ["$_id", "$$authorId"],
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
        ],
        as: "_author",
      },
    },
    {
      $lookup: {
        from: "uploads",
        let: {
          avatarId: {
            $arrayElemAt: ["$_author.avatarId", 0],
          },
          authorId: "$authorId",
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
                  { $eq: ["$uploadedBy", "$$authorId"] },
                ],
              },
            },
          },
          {
            $project: {
              _id: 1,
              url: 1,
            },
          },
        ],
        as: "_avatar",
      },
    },
    {
      $lookup: {
        from: "uploads",
        let: {
          imageIds: "$imageIds",
          authorId: "$authorId",
        },
        pipeline: [
          {
            $match: {
              purpose: "post",
              status: "attached",
              url: { $type: "string", $ne: "" },
              $expr: {
                $and: [
                  {
                    $in: [
                      "$_id",
                      { $ifNull: ["$$imageIds", []] },
                    ],
                  },
                  { $eq: ["$uploadedBy", "$$authorId"] },
                ],
              },
            },
          },
          {
            $project: {
              _id: 1,
              url: 1,
            },
          },
        ],
        as: "_images",
      },
    },
    {
      $lookup: {
        from: "comments",
        let: { postId: "$_id" },
        pipeline: [
          {
            $match: {
              deletedAt: null,
              $expr: {
                $eq: ["$postId", "$$postId"],
              },
            },
          },
          { $count: "count" },
        ],
        as: "_comments",
      },
    },
  ];
}

const dateTime = (value) =>
  new Date(value).toISOString();

// Chuyển dữ liệu MongoDB thành Public Post DTO
export function toPublicPostDto(row) {
  const author = row._author?.[0];

  if (
    !author ||
    String(author._id) !== String(row.authorId) ||
    typeof author.name !== "string"
  ) {
    throw new Error("Post author reference is invalid");
  }

  const imageById = new Map(
    (row._images ?? []).map((image) => [
      String(image._id),
      image,
    ])
  );

  if (
    !Array.isArray(row.imageIds) ||
    row.imageIds.length < 1 ||
    row.imageIds.length > 5
  ) {
    throw new Error("Post image references are invalid");
  }

  const images = row.imageIds.map((id) => {
    const image = imageById.get(String(id));

    if (
      !image ||
      typeof image.url !== "string" ||
      !image.url.trim()
    ) {
      throw new Error("Post image reference is unavailable");
    }

    return {
      imageId: String(id),
      url: image.url,
    };
  });

  return {
    _id: String(row._id),
    authorId: String(row.authorId),

    author: {
      _id: String(author._id),
      name: author.name,
      avatarUrl: row._avatar?.[0]?.url ?? null,
    },

    type: row.type,
    title: row.title,
    petName: row.petName ?? null,
    species: row.species,
    customSpecies: row.customSpecies ?? null,
    breed: row.breed ?? null,
    gender: row.gender,
    ageMonths: row.ageMonths ?? null,

    colors: [...row.colors],

    characteristics: row.characteristics ?? null,
    description: row.description,

    city: row.city,
    area: row.area,

    eventDate:
      row.eventDate == null
        ? null
        : dateTime(row.eventDate).slice(0, 10),

    healthCondition: row.healthCondition ?? null,
    adoptionCondition: row.adoptionCondition ?? null,

    images,
    status: row.status,
    commentCount: row._comments?.[0]?.count ?? 0,

    createdAt: dateTime(row.createdAt),
    updatedAt: dateTime(row.updatedAt),
  };
}