// TV1-11: Thuật toán gợi ý thú cưng tương đồng

const DAY_MS = 24 * 60 * 60 * 1000;

export const MIN_MATCH_SCORE = 60;
export const MAX_MATCH_RESULTS = 5;

// Xác định loại bài đối ứng
export function getOppositePostType(type) {
  if (type === "lost") return "found";
  if (type === "found") return "lost";

  return null;
}

function isPublicPost(post) {
  return (
    post != null &&
    post.isHidden === false &&
    post.deletedAt == null
  );
}

// Chuẩn hóa loài tự nhập theo hợp đồng
function normalizeCustomSpecies(value) {
  if (typeof value !== "string") {
    return "";
  }

  return value
    .trim()
    .normalize("NFC")
    .toLowerCase()
    .normalize("NFC");
}

// So sánh ngày nghiệp vụ theo UTC
function getDateOnlyMs(value) {
  if (value instanceof Date) {
    const time = value.getTime();

    return Number.isFinite(time) &&
      time % DAY_MS === 0
      ? time
      : null;
  }

  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return null;
  }

  const date = new Date(
    `${value}T00:00:00.000Z`
  );

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    return null;
  }

  return date.getTime();
}

// Tính điểm màu lông theo tập hợp
function getColorScore(sourceColors, candidateColors) {
  if (
    !Array.isArray(sourceColors) ||
    !Array.isArray(candidateColors)
  ) {
    return 0;
  }

  const source = new Set(sourceColors);
  const candidate = new Set(candidateColors);

  if (!source.size || !candidate.size) {
    return 0;
  }

  const common = [...source].filter(
    (color) => candidate.has(color)
  ).length;

  if (
    source.size === candidate.size &&
    common === source.size
  ) {
    return 30;
  }

  return common > 0 ? 15 : 0;
}

// Tính điểm khu vực theo mã địa phương
function getLocationScore(source, candidate) {
  if (
    typeof source.city !== "string" ||
    source.city !== candidate.city
  ) {
    return 0;
  }

  if (
    typeof source.area === "string" &&
    source.area === candidate.area
  ) {
    return 25;
  }

  return 15;
}

// Tính điểm tương đồng giữa hai bài
// null: không đủ điều kiện đối chiếu
export function scorePetMatch(source, candidate) {
  if (
    !isPublicPost(source) ||
    !isPublicPost(candidate)
  ) {
    return null;
  }

  if (
    source._id == null ||
    candidate._id == null ||
    String(source._id).toLowerCase() ===
      String(candidate._id).toLowerCase()
  ) {
    return null;
  }

  const oppositeType = getOppositePostType(
    source.type
  );

  if (
    !oppositeType ||
    candidate.type !== oppositeType
  ) {
    return null;
  }

  // Chỉ gợi ý bài đối ứng đang hoạt động
  if (candidate.status !== "active") {
    return null;
  }

  // Cùng loài là điều kiện bắt buộc
  if (source.species !== candidate.species) {
    return null;
  }

  if (source.species === "other") {
    const sourceSpecies = normalizeCustomSpecies(
      source.customSpecies
    );

    const candidateSpecies = normalizeCustomSpecies(
      candidate.customSpecies
    );

    if (
      !sourceSpecies ||
      sourceSpecies !== candidateSpecies
    ) {
      return null;
    }
  }

  const lostPost =
    source.type === "lost" ? source : candidate;

  const foundPost =
    source.type === "found" ? source : candidate;

  const lostDate = getDateOnlyMs(
    lostPost.eventDate
  );

  const foundDate = getDateOnlyMs(
    foundPost.eventDate
  );

  // Ngày tìm thấy không thể trước ngày thất lạc
  if (
    lostDate === null ||
    foundDate === null ||
    foundDate < lostDate
  ) {
    return null;
  }

  const dayDifference =
    (foundDate - lostDate) / DAY_MS;

  let timeScore = 0;

  if (dayDifference <= 7) {
    timeScore = 15;
  } else if (dayDifference <= 30) {
    timeScore = 10;
  }

  return (
    30 +
    getColorScore(source.colors, candidate.colors) +
    getLocationScore(source, candidate) +
    timeScore
  );
}

// Sắp xếp theo điểm, ngày tạo và ID
function compareMatches(a, b) {
  if (a.matchScore !== b.matchScore) {
    return b.matchScore - a.matchScore;
  }

  const aTime = new Date(
    a.post.createdAt
  ).getTime();

  const bTime = new Date(
    b.post.createdAt
  ).getTime();

  const aCreatedAt = Number.isFinite(aTime)
    ? aTime
    : Number.NEGATIVE_INFINITY;

  const bCreatedAt = Number.isFinite(bTime)
    ? bTime
    : Number.NEGATIVE_INFINITY;

  if (aCreatedAt !== bCreatedAt) {
    return bCreatedAt - aCreatedAt;
  }

  const aId = String(a.post._id);
  const bId = String(b.post._id);

  if (aId === bId) return 0;

  return aId < bId ? 1 : -1;
}

// Lọc, sắp xếp và giới hạn kết quả
export function rankPetMatches(source, candidates) {
  return candidates
    .map((post) => ({
      post,
      matchScore: scorePetMatch(source, post),
    }))
    .filter(
      (item) =>
        item.matchScore !== null &&
        item.matchScore >= MIN_MATCH_SCORE
    )
    .sort(compareMatches)
    .slice(0, MAX_MATCH_RESULTS);
}