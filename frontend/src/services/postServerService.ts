import "server-only";

import type {
  ApiResponse,
  Paged,
  PostDto,
  PostType,
  PostListQuery,
  PostMatchesResult,
} from "@/types/post";

// Gọi API công khai từ Next.js Server
async function fetchPublic<T>(
  path: string,
  options: RequestInit
): Promise<ApiResponse<T>> {

  const baseUrl = process.env.API_URL?.trim();

  if (!baseUrl) {
    return {
      success: false,
      data: null,
      code: "INTERNAL_ERROR",
      message: "Chưa cấu hình nguồn dữ liệu bài đăng.",
    };
  }

  let response: Response;

  try {
    response = await fetch(
      new URL(path, baseUrl),
      {
        ...options,
        method: "GET",
        headers: {
          Accept: "application/json",
        },
      }
    );
  } catch {
    return {
      success: false,
      data: null,
      code: "NETWORK_ERROR",
      message: "Không thể kết nối máy chủ.",
    };
  }

  try {
    const result =
      (await response.json()) as ApiResponse<T>;

    if (
      response.ok &&
      result.success === true &&
      result.data != null &&
      typeof result.message === "string"
    ) {
      return result;
    }

    if (
      !response.ok &&
      result.success === false &&
      result.data === null &&
      typeof result.code === "string" &&
      typeof result.message === "string"
    ) {
      return result;
    }
  } catch {
    // Response không đúng định dạng JSON
  }

  return {
    success: false,
    data: null,
    code: "INTERNAL_ERROR",
    message: "Dữ liệu phản hồi không hợp lệ.",
  };
}

// ISR: Danh sách bài đăng công khai
export async function getServerPosts(
  type?: PostType,
  options: Pick<PostListQuery, "status" | "limit"> = {}
): Promise<ApiResponse<Paged<PostDto>>> {
  const params = new URLSearchParams({
    status: options.status ?? "active",
    sort: "newest",
    page: "1",
    limit: String(options.limit ?? 12),
  });

  if (type) {
    params.set("type", type);
  }

  return fetchPublic<Paged<PostDto>>(
    `/api/posts?${params.toString()}`,
    {
      next: {
        revalidate: 60,
        tags: ["posts"],
      },
    }
  );
}
export interface HomeStatistics {
  totalPosts: number | null;
  reunited: number | null;
  adopted: number | null;
  foundActive: number | null;
  lostActive: number | null;
  adoptionActive: number | null;
}

export async function getHomeStatistics(): Promise<HomeStatistics> {
  const [
    total,
    lostDone,
    foundDone,
    adoptionDone,
    foundActive,
    lostActive,
    adoptionActive,
  ] = await Promise.all([
    getServerPosts(undefined, {
      status: "all",
      limit: 1,
    }),
    getServerPosts("lost", {
      status: "completed",
      limit: 1,
    }),
    getServerPosts("found", {
      status: "completed",
      limit: 1,
    }),
    getServerPosts("adoption", {
      status: "completed",
      limit: 1,
    }),
    getServerPosts("found"),
    getServerPosts("lost"),
    getServerPosts("adoption"),
  ]);

  const count = (result: ApiResponse<Paged<PostDto>>) =>
    result.success ? result.data.total : null;

  const lost = count(lostDone);
  const found = count(foundDone);

  return {
    totalPosts: count(total),
    reunited:
      lost !== null && found !== null
        ? lost + found
        : null,
    adopted: count(adoptionDone),
    foundActive: count(foundActive),
    lostActive: count(lostActive),
    adoptionActive: count(adoptionActive),
  };
}
// SSR: Chi tiết bài đăng công khai
export async function getServerPostById(
  id: string
): Promise<ApiResponse<PostDto>> {

  if (!/^[0-9a-fA-F]{24}$/.test(id)) {
    return {
      success: false,
      data: null,
      code: "VALIDATION_ERROR",
      message: "ID bài đăng không hợp lệ.",
      errors: [
        {
          field: "id",
          message: "ID bài đăng không hợp lệ.",
        },
      ],
    };
  }

  return fetchPublic<PostDto>(
    `/api/posts/${encodeURIComponent(id)}`,
    {
      cache: "no-store",
    }
  );
}
// SSR: Gợi ý thú cưng tương đồng
export async function getServerPostMatches(
  id: string
): Promise<ApiResponse<PostMatchesResult>> {
  if (!/^[0-9a-fA-F]{24}$/.test(id)) {
    return {
      success: false,
      data: null,
      code: "VALIDATION_ERROR",
      message: "ID bài đăng không hợp lệ.",
      errors: [
        {
          field: "id",
          message: "ID bài đăng không hợp lệ.",
        },
      ],
    };
  }

  const result = await fetchPublic<PostMatchesResult>(
    `/api/posts/${encodeURIComponent(id)}/matches`,
    {
      cache: "no-store",
    }
  );

  if (
    result.success &&
    !Array.isArray(result.data.items)
  ) {
    return {
      success: false,
      data: null,
      code: "INTERNAL_ERROR",
      message: "Dữ liệu gợi ý không hợp lệ.",
    };
  }

  return result;
}