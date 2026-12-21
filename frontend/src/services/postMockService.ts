/** TV1-04 mock API adapter. Does not implement Diệp's apiClient or auth.
 * Uses only public DTOs from TV1-03; replace with real read adapter later.
 */
import { mockPosts } from "../mocks/posts.mock";
import type { ApiResponse, Paged, PostDto, PostListQuery, PostType } from "../types/post";
import { provinces, getWards } from "../lib/locations";

const types = ["lost", "found", "adoption"] as const;
const species = ["dog", "cat", "bird", "rabbit", "hamster", "other"] as const;
const statuses = ["active", "completed", "all"] as const;
const sorts = ["newest", "oldest"] as const;
const keys = ["keyword", "type", "species", "city", "area", "status", "sort", "page", "limit"] as const;

function success<T>(data: T): ApiResponse<T> {
  return { success: true, data, message: "Thành công" };
}

function failure<T>(code: string, message: string, errors?: { field: string; message: string }[]): ApiResponse<T> {
  return { success: false, data: null, code, message, ...(errors?.length ? { errors } : {}) };
}

function includes<T extends string>(choices: readonly T[], value: unknown): value is T {
  return typeof value === "string" && choices.some((choice) => choice === value);
}

/** Accept URLSearchParams from the UI. Fixed category type always wins. */
export function parsePostListQuery(params: Pick<URLSearchParams, "get" | "getAll" | "keys">, fixedType?: PostType): ApiResponse<PostListQuery> {
  const errors: { field: string; message: string }[] = [];
  for (const key of new Set(params.keys())) {
    if (!keys.some((name) => name === key) || params.getAll(key).length > 1) {
      errors.push({ field: key, message: "Tham số không hợp lệ." });
    }
  }
  const values = (key: string) => params.get(key) ?? undefined;
  const query: PostListQuery = {
    status: "active", sort: "newest", page: 1, limit: 12,
  };
  const keyword = values("keyword")?.trim();
  if (keyword !== undefined) {
    if (keyword.length > 100) errors.push({ field: "keyword", message: "Từ khóa tối đa 100 ký tự." });
    else query.keyword = keyword;
  }

  const rawType = values("type");
  if (rawType !== undefined) {
    if (includes(types, rawType)) query.type = rawType;
    else errors.push({ field: "type", message: "Loại bài không hợp lệ." });
  }
  if (fixedType) query.type = fixedType;
  const rawSpecies = values("species");
  if (rawSpecies !== undefined) {
    if (includes(species, rawSpecies)) query.species = rawSpecies;
    else errors.push({ field: "species", message: "Loài không hợp lệ." });
  }
  const status = values("status");
  if (status !== undefined) {
    if (includes(statuses, status)) query.status = status;
    else errors.push({ field: "status", message: "Trạng thái không hợp lệ." });
  }
  const sort = values("sort");
  if (sort !== undefined) {
    if (includes(sorts, sort)) query.sort = sort;
    else errors.push({ field: "sort", message: "Thứ tự không hợp lệ." });
  }
  const city = values("city");
  const area = values("area");
  if (city !== undefined) {
    if (provinces.some((item) => item.code === city)) query.city = city;
    else errors.push({ field: "city", message: "Mã tỉnh/thành không hợp lệ." });
  }
  if (area !== undefined) {
    if (query.city && getWards(query.city).some((item) => item.code === area)) query.area = area;
    else errors.push({ field: "area", message: "Mã xã/phường phải thuộc tỉnh/thành đã chọn." });
  }
  for (const key of ["page", "limit"] as const) {
    const raw = values(key);
    if (raw === undefined) continue;
    const number = /^\d+$/.test(raw) ? Number(raw) : NaN;
    if (!Number.isSafeInteger(number) || number < 1 || (key === "limit" && number > 50)) {
      errors.push({ field: key, message: key === "page" ? "Trang không hợp lệ." : "Giới hạn phải từ 1 đến 50." });
    } else query[key] = number;
  }
  return errors.length ? failure("VALIDATION_ERROR", "Bộ lọc không hợp lệ.", errors) : success(query);
}

export function toPostSearchParams(query: PostListQuery, fixedType?: PostType): URLSearchParams {
  const params = new URLSearchParams();
  for (const key of keys) {
    if (key === "type" && fixedType) continue;
    const value = query[key];
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  return params;
}

function normalize(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[đĐ]/g, "d").toLowerCase().trim();
}

function filterPublicPosts(query: PostListQuery): PostDto[] {
  const keyword = normalize(query.keyword ?? "");
  const status = query.status ?? "active";
  return mockPosts.filter((post) => {
    if (query.type && post.type !== query.type) return false;
    if (query.species && post.species !== query.species) return false;
    if (query.city && post.city !== query.city) return false;
    if (query.area && post.area !== query.area) return false;
    if (status !== "all" && post.status !== status) return false;
    if (keyword) {
      const searchable = normalize([
        post.title, post.petName, post.breed, post.customSpecies, post.characteristics, post.description,
      ].filter(Boolean).join(" "));
      if (!searchable.includes(keyword)) return false;
    }
    return true;
  });
}

export function getMockPostCounts(query: PostListQuery): Record<"all" | PostType, number> {
  const posts = filterPublicPosts({ ...query, type: undefined });
  return { all: posts.length, lost: posts.filter((p) => p.type === "lost").length,
    found: posts.filter((p) => p.type === "found").length,
    adoption: posts.filter((p) => p.type === "adoption").length };
}

/** Optional failure flag is for isolated tests, not a public query parameter. */
export async function getMockPosts(query: PostListQuery = {}, test?: { fail?: boolean }): Promise<ApiResponse<Paged<PostDto>>> {
  if (test?.fail) return failure("INTERNAL_ERROR", "Không thể tải danh sách bài đăng.");
  const parsed = parsePostListQuery(toPostSearchParams(query));
  if (!parsed.success) return parsed;
  const valid = parsed.data;
  const page = valid.page ?? 1;
  const limit = valid.limit ?? 12;
  const sign = valid.sort === "oldest" ? 1 : -1;
  const posts = filterPublicPosts(valid).sort((a, b) =>
    sign * (Date.parse(a.createdAt) - Date.parse(b.createdAt) || a._id.localeCompare(b._id)));
  return success({
    items: posts.slice((page - 1) * limit, page * limit),
    page, limit, total: posts.length, totalPages: Math.ceil(posts.length / limit),
  });
}

export async function getMockPostById(id: string, test?: { fail?: boolean }): Promise<ApiResponse<PostDto>> {
  if (test?.fail) return failure("INTERNAL_ERROR", "Không thể tải bài đăng.");
  const post = mockPosts.find((item) => item._id === id);
  return post ? success(post) : failure("NOT_FOUND", "Không tìm thấy bài đăng.");
}
