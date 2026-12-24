import test from "node:test";
import assert from "node:assert/strict";

import {
  createPostMatchingService,
} from "../src/services/post-matching.service.js";

import {
  publicPostJoinStages,
} from "../src/services/post-read.helpers.js";

const OWNER = "100000000000000000000001";
const IMAGE_ID = "400000000000000000000001";

function makeId(value) {
  return value.toString(16).padStart(24, "0");
}

function makePost(type, id, overrides = {}) {
  return {
    _id: makeId(id),
    authorId: OWNER,

    type,
    title: "Bài đăng kiểm thử PawHome",
    petName: "Mướp",
    species: "cat",
    customSpecies: null,
    breed: "Mèo ta",
    gender: "male",
    ageMonths: 24,
    colors: ["yellow", "white"],

    characteristics: "Đeo vòng cổ đỏ",
    description: "Nội dung kiểm thử matching.",

    city: "01",
    area: "00004",

    eventDate:
      type === "adoption"
        ? null
        : new Date(
          type === "lost"
            ? "2026-10-01"
            : "2026-10-08"
        ),

    healthCondition:
      type === "adoption" ? "Khỏe mạnh" : null,

    adoptionCondition: null,

    imageIds: [IMAGE_ID],

    status: "active",
    isHidden: false,
    deletedAt: null,

    createdAt: new Date("2026-10-10"),
    updatedAt: new Date("2026-10-10"),

    _author: [{
      _id: OWNER,
      name: "Fixture User",
      email: "private@example.test",
      passwordHash: "private",
    }],

    _avatar: [],

    _images: [{
      _id: IMAGE_ID,
      url: "https://example.com/pet.jpg",
    }],

    _comments: [{
      count: 3,
    }],

    ...overrides,
  };
}

function makeFixture(records, {
  failure = null,
  beforeJoin = null,
} = {}) {
  const calls = [];

  function matches(record, filter) {
    return Object.entries(filter).every(
      ([key, value]) => {
        if (value === null) {
          return record[key] == null;
        }

        if (
          typeof value === "object" &&
          Object.hasOwn(value, "$ne")
        ) {
          return (
            String(record[key]) !== String(value.$ne)
          );
        }

        if (
          typeof value === "object" &&
          Object.hasOwn(value, "$in")
        ) {
          return value.$in.some(
            (id) =>
              String(record[key]) === String(id)
          );
        }

        return String(record[key]) === String(value);
      }
    );
  }

  function createQuery(method, result) {
    return {
      select(fields) {
        assert.ok(fields.includes("species"));
        assert.ok(fields.includes("eventDate"));
        assert.ok(fields.includes("colors"));

        return this;
      },

      lean() {
        return this;
      },

      async exec() {
        if (failure === method) {
          throw new Error(`${method} failed`);
        }

        return result;
      },
    };
  }

  const PostModel = {
    db: {
      readyState: 1,
    },

    findOne(filter) {
      calls.push({
        method: "findOne",
        filter,
      });

      return createQuery(
        "findOne",
        records.find(
          (record) => matches(record, filter)
        ) ?? null
      );
    },

    find(filter) {
      calls.push({
        method: "find",
        filter,
      });

      return createQuery(
        "find",
        records.filter(
          (record) => matches(record, filter)
        )
      );
    },

    aggregate(pipeline) {
      calls.push({
        method: "aggregate",
        pipeline,
      });

      assert.deepEqual(
        pipeline.slice(1),
        publicPostJoinStages()
      );

      return {
        async exec() {
          if (failure === "aggregate") {
            throw new Error("aggregate failed");
          }

          beforeJoin?.(records);

          return records
            .filter(
              (record) =>
                matches(record, pipeline[0].$match)
            )
            .reverse();
        },
      };
    },
  };

  const service = createPostMatchingService({
    PostModel,
  });

  return {
    service,
    PostModel,
    calls,
  };
}

// 1. Lost đối chiếu Found và trả Public Post DTO
test("Lost matching Found va tra dung Public DTO", async () => {
  const source = makePost("lost", 1);
  const candidate = makePost("found", 2);

  const { service, calls } = makeFixture([
    source,
    candidate,

    makePost("found", 3, {
      species: "dog",
    }),

    makePost("found", 4, {
      status: "completed",
    }),

    makePost("found", 5, {
      isHidden: true,
    }),

    makePost("found", 6, {
      deletedAt: new Date("2026-10-15"),
    }),

    makePost("adoption", 7),
  ]);

  const result = await service.getPublicPostMatches(
    source._id
  );

  assert.equal(result.items.length, 1);

  const { post, matchScore } = result.items[0];

  assert.equal(post._id, candidate._id);
  assert.equal(matchScore, 100);
  assert.equal(post.type, "found");
  assert.equal(post.author.name, "Fixture User");
  assert.equal(post.commentCount, 3);
  assert.equal(post.images[0].imageId, IMAGE_ID);

  assert.equal("email" in post.author, false);
  assert.equal("passwordHash" in post.author, false);
  assert.equal("isHidden" in post, false);
  assert.equal("deletedAt" in post, false);
  assert.equal("imageIds" in post, false);

  const filter = calls[1].filter;

  assert.equal(filter.type, "found");
  assert.equal(filter.species, "cat");
  assert.equal(filter.status, "active");
  assert.equal(filter.isHidden, false);
  assert.equal(filter.deletedAt, null);

  assert.equal(
    String(filter._id.$ne),
    source._id
  );
});

// 2. Found đối chiếu Lost
test("Found matching Lost dung chieu", async () => {
  const source = makePost("found", 1);
  const candidate = makePost("lost", 2);

  const { service, calls } = makeFixture([
    source,
    candidate,
  ]);

  const result = await service.getPublicPostMatches(
    source._id
  );

  assert.equal(result.items.length, 1);
  assert.equal(result.items[0].post.type, "lost");
  assert.equal(result.items[0].matchScore, 100);
  assert.equal(calls[1].filter.type, "lost");
});

// 3. Bài nguồn không công khai hoặc không tồn tại
test("Khong tim thay bai nguon tra ve null", async () => {
  for (const records of [
    [],

    [makePost("lost", 1, {
      isHidden: true,
    })],

    [makePost("lost", 1, {
      deletedAt: new Date("2026-10-15"),
    })],
  ]) {
    const { service, calls } = makeFixture(records);

    const result =
      await service.getPublicPostMatches(makeId(1));

    assert.equal(result, null);

    assert.deepEqual(
      calls.map((call) => call.method),
      ["findOne"]
    );
  }
});

// 4. Adoption không có Matching
test("Adoption tra ve items rong", async () => {
  const source = makePost("adoption", 1);

  const { service, calls } = makeFixture([
    source,
    makePost("found", 2),
  ]);

  const result = await service.getPublicPostMatches(
    source._id
  );

  assert.deepEqual(result, { items: [] });

  assert.deepEqual(
    calls.map((call) => call.method),
    ["findOne"]
  );
});

// 5. Không có ứng viên đạt ngưỡng
test("Khong join khi ung vien duoi nguong", async () => {
  const source = makePost("lost", 1);

  const { service, calls } = makeFixture([
    source,

    makePost("found", 2, {
      colors: ["yellow"],
      city: "04",
      area: "01273",
      eventDate: new Date("2026-10-09"),
    }),
  ]);

  const result = await service.getPublicPostMatches(
    source._id
  );

  assert.deepEqual(result, { items: [] });

  assert.deepEqual(
    calls.map((call) => call.method),
    ["findOne", "find"]
  );
});

// 6. Bài nguồn hoàn thành vẫn công khai
test("Bai nguon completed van matching duoc", async () => {
  const source = makePost("lost", 1, {
    status: "completed",
  });

  const { service } = makeFixture([
    source,
    makePost("found", 2),
  ]);

  const result = await service.getPublicPostMatches(
    source._id
  );

  assert.equal(result.items.length, 1);
  assert.equal(result.items[0].matchScore, 100);
});

// 7. Tính điểm trước khi giới hạn và join
test("Chi join 5 bai co diem cao nhat", async () => {
  const source = makePost("lost", 1);

  const candidates = [2, 3, 4, 5, 6, 7].map(
    (id) => makePost("found", id, {
      createdAt: new Date(
        id === 7 ? "2026-10-12" : "2026-10-11"
      ),
    })
  );

  candidates.unshift(
    makePost("found", 99, {
      colors: ["yellow"],
      createdAt: new Date("2026-10-13"),
    })
  );

  const { service, calls } = makeFixture([
    source,
    ...candidates,
  ]);

  const result = await service.getPublicPostMatches(
    source._id
  );

  const expectedIds = [7, 6, 5, 4, 3].map(makeId);

  assert.equal(result.items.length, 5);

  assert.deepEqual(
    result.items.map((item) => item.post._id),
    expectedIds
  );

  const aggregateCall = calls.find(
    (call) => call.method === "aggregate"
  );

  const selectedIds =
    aggregateCall.pipeline[0].$match._id.$in;

  assert.deepEqual(
    selectedIds.map(String),
    expectedIds
  );
});

// 8. Other chuẩn hóa customSpecies
test("Matching other theo trim case Unicode", async () => {
  const source = makePost("lost", 1, {
    species: "other",
    customSpecies: "  Chim Én ",
  });

  const { service } = makeFixture([
    source,

    makePost("found", 2, {
      species: "other",
      customSpecies: "chim E\u0301n",
    }),

    makePost("found", 3, {
      species: "other",
      customSpecies: "Chim sẻ",
    }),
  ]);

  const result = await service.getPublicPostMatches(
    source._id
  );

  assert.equal(result.items.length, 1);

  assert.equal(
    result.items[0].post._id,
    makeId(2)
  );
});

// 9. Ứng viên bị ẩn giữa hai truy vấn
test("Khong tra bai vua bi an khi join", async () => {
  const source = makePost("lost", 1);
  const candidate = makePost("found", 2);

  const { service } = makeFixture(
    [source, candidate],
    {
      beforeJoin(records) {
        records.find(
          (record) => record._id === candidate._id
        ).isHidden = true;
      },
    }
  );

  const result = await service.getPublicPostMatches(
    source._id
  );

  assert.deepEqual(result, { items: [] });
});

// 10. MongoDB chưa kết nối
test("MongoDB chua ket noi", async () => {
  const { service, PostModel, calls } =
    makeFixture([]);

  PostModel.db.readyState = 0;

  await assert.rejects(
    () => service.getPublicPostMatches(makeId(1)),
    /MongoDB connection is not ready/
  );

  assert.deepEqual(calls, []);
});

// 11. Lỗi truy vấn được chuyển về Controller
test("Khong nuot loi truy van MongoDB", async () => {
  for (const failure of [
    "findOne",
    "find",
    "aggregate",
  ]) {
    const { service } = makeFixture(
      [
        makePost("lost", 1),
        makePost("found", 2),
      ],
      { failure }
    );

    await assert.rejects(
      () => service.getPublicPostMatches(makeId(1)),
      new RegExp(`${failure} failed`)
    );
  }
});