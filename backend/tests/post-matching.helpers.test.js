import test from "node:test";
import assert from "node:assert/strict";

import {
  scorePetMatch,
  rankPetMatches,
  getOppositePostType,
} from "../src/services/post-matching.helpers.js";

const DAY_MS = 24 * 60 * 60 * 1000;

function makeId(value) {
  return value.toString(16).padStart(24, "0");
}

function makePost(type, overrides = {}) {
  return {
    _id: makeId(type === "lost" ? 1 : 2),
    type,
    species: "cat",
    customSpecies: null,
    colors: ["yellow", "white"],
    city: "01",
    area: "00004",
    eventDate: new Date(
      type === "lost"
        ? "2026-10-01"
        : "2026-10-08"
    ),
    status: "active",
    isHidden: false,
    deletedAt: null,
    createdAt: new Date("2026-10-10"),
    ...overrides,
  };
}

// 1. Xác định loại bài đối ứng
test("Xac dinh dung loai bai doi ung", () => {
  assert.equal(getOppositePostType("lost"), "found");
  assert.equal(getOppositePostType("found"), "lost");
  assert.equal(getOppositePostType("adoption"), null);
});

// 2. Điểm tối đa và đối chiếu hai chiều
test("Matching hai chieu dat 100 diem", () => {
  const lost = makePost("lost");
  const found = makePost("found");

  assert.equal(scorePetMatch(lost, found), 100);
  assert.equal(scorePetMatch(found, lost), 100);
});

// 3. Điểm màu lông
test("Tinh dung diem theo tap mau", () => {
  const source = makePost("lost");

  const cases = [
    [["white", "yellow"], 100],
    [["yellow"], 85],
    [["yellow", "white", "black"], 85],
    [["black"], 70],
  ];

  for (const [colors, expected] of cases) {
    const candidate = makePost("found", { colors });

    assert.equal(
      scorePetMatch(source, candidate),
      expected
    );
  }
});

// 4. Điểm khu vực
test("Tinh dung diem khu vuc", () => {
  const source = makePost("lost");

  assert.equal(
    scorePetMatch(
      source,
      makePost("found", {
        city: "01",
        area: "00004",
      })
    ),
    100
  );

  assert.equal(
    scorePetMatch(
      source,
      makePost("found", {
        city: "01",
        area: "00008",
      })
    ),
    90
  );

  assert.equal(
    scorePetMatch(
      source,
      makePost("found", {
        city: "04",
        area: "01273",
      })
    ),
    75
  );
});

// 5. Các mốc thời gian
test("Tinh dung diem tai cac moc 0 7 8 30 31 ngay", () => {
  const source = makePost("lost");

  for (const [days, expected] of [
    [0, 100],
    [7, 100],
    [8, 95],
    [30, 95],
    [31, 85],
  ]) {
    const eventDate = new Date(
      source.eventDate.getTime() + days * DAY_MS
    );

    const candidate = makePost("found", {
      eventDate,
    });

    assert.equal(
      scorePetMatch(source, candidate),
      expected
    );
  }
});

// 6. Ngày tìm thấy trước ngày thất lạc
test("Loai found truoc lost theo ca hai chieu", () => {
  const lost = makePost("lost");
  const found = makePost("found", {
    eventDate: new Date("2026-09-30"),
  });

  assert.equal(scorePetMatch(lost, found), null);
  assert.equal(scorePetMatch(found, lost), null);
});

// 7. Điều kiện loại bài và loài
test("Loai bai cung type adoption khac loai va chinh no", () => {
  const source = makePost("lost");

  const candidates = [
    makePost("lost", { _id: makeId(3) }),
    makePost("adoption"),
    makePost("found", { species: "dog" }),
    makePost("found", { _id: source._id }),
  ];

  for (const candidate of candidates) {
    assert.equal(
      scorePetMatch(source, candidate),
      null
    );
  }
});

// 8. Chuẩn hóa customSpecies
test("Other so sanh trim case va Unicode", () => {
  const source = makePost("lost", {
    species: "other",
    customSpecies: "  Chim Én ",
  });

  const matching = makePost("found", {
    species: "other",
    customSpecies: "chim E\u0301n",
  });

  assert.equal(
    scorePetMatch(source, matching),
    100
  );

  for (const customSpecies of [
    "Chim sẻ",
    "Chim En",
    "",
    null,
  ]) {
    const candidate = makePost("found", {
      species: "other",
      customSpecies,
    });

    assert.equal(
      scorePetMatch(source, candidate),
      null
    );
  }
});

// 9. Loại các ứng viên không đủ điều kiện
test("Loai ung vien completed hidden deleted", () => {
  const source = makePost("lost");

  for (const overrides of [
    { status: "completed" },
    { isHidden: true },
    { deletedAt: new Date("2026-10-15") },
  ]) {
    assert.equal(
      scorePetMatch(
        source,
        makePost("found", overrides)
      ),
      null
    );
  }
});

// 10. Bài nguồn phải công khai
test("Khong matching bai nguon an hoac da xoa", () => {
  const candidate = makePost("found");

  for (const overrides of [
    { isHidden: true },
    { deletedAt: new Date("2026-10-15") },
  ]) {
    assert.equal(
      scorePetMatch(
        makePost("lost", overrides),
        candidate
      ),
      null
    );
  }
});

// 11. Bài nguồn completed vẫn còn công khai
test("Bai nguon completed van co the doi chieu", () => {
  const source = makePost("lost", {
    status: "completed",
  });

  assert.equal(
    scorePetMatch(source, makePost("found")),
    100
  );
});

// 12. Dữ liệu ngày không hợp lệ
test("Loai ngay nghiep vu khong hop le", () => {
  const source = makePost("lost");

  for (const eventDate of [
    null,
    undefined,
    "2026-02-30",
    "invalid",
    new Date("invalid"),
  ]) {
    assert.equal(
      scorePetMatch(
        source,
        makePost("found", { eventDate })
      ),
      null
    );
  }
});

// 13. Ngưỡng tối thiểu 60 điểm
test("Chi lay ket qua tu 60 diem", () => {
  const source = makePost("lost");

  const candidate55 = makePost("found", {
    _id: makeId(20),
    colors: ["yellow"],
    city: "04",
    area: "01273",
    eventDate: new Date("2026-10-09"),
  });

  const candidate60 = makePost("found", {
    _id: makeId(21),
    colors: ["yellow"],
    city: "01",
    area: "00008",
    eventDate: new Date("2026-11-01"),
  });

  assert.equal(
    scorePetMatch(source, candidate55),
    55
  );

  assert.equal(
    scorePetMatch(source, candidate60),
    60
  );

  assert.deepEqual(
    rankPetMatches(
      source,
      [candidate55, candidate60]
    ),
    [{
      post: candidate60,
      matchScore: 60,
    }]
  );
});

// 14. Xếp điểm trước, sau đó createdAt và ID
test("Sap xep dung thu tu va gioi han 5 ket qua", () => {
  const source = makePost("lost");

  const candidates = [2, 3, 4, 5, 6, 7].map(
    (id) => makePost("found", {
      _id: makeId(id),
      createdAt: new Date(
        id === 7 ? "2026-10-12" : "2026-10-11"
      ),
    })
  );

  // Bài mới hơn nhưng điểm thấp hơn
  candidates.unshift(
    makePost("found", {
      _id: makeId(99),
      colors: ["yellow"],
      createdAt: new Date("2026-10-13"),
    })
  );

  const results = rankPetMatches(
    source,
    candidates
  );

  assert.equal(results.length, 5);

  assert.deepEqual(
    results.map((item) => item.post._id),
    [7, 6, 5, 4, 3].map(makeId)
  );

  assert.ok(
    results.every((item) => item.matchScore === 100)
  );
});

// 15. Không có kết quả
test("Tra ve mang rong khi khong co bai phu hop", () => {
  const source = makePost("lost");

  assert.deepEqual(
    rankPetMatches(source, []),
    []
  );

  assert.deepEqual(
    rankPetMatches(source, [
      makePost("found", { species: "dog" }),
    ]),
    []
  );

  assert.deepEqual(
    rankPetMatches(
      makePost("adoption"),
      [makePost("found")]
    ),
    []
  );
});