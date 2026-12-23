const OBJECT_ID = /^[0-9a-fA-F]{24}$/;

function failure(
  status: number,
  code: string,
  message: string,
): Response {
  return Response.json(
    {
      success: false,
      data: null,
      message,
      code,
      errors: [],
    },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}

export async function commentProxy(
  request: Request,
  path: string[],
): Promise<Response> {
  const method = request.method;

  const validId =
    typeof path[0] === "string" &&
    OBJECT_ID.test(path[0]);

  const isReplies =
    path.length === 2 &&
    path[1] === "replies";

  const isComment = path.length === 1;

  if (!validId || (!isReplies && !isComment)) {
    return failure(
      400,
      "VALIDATION_ERROR",
      "Đường dẫn bình luận không hợp lệ.",
    );
  }

  const validMethod =
    (isReplies && method === "GET") ||
    (isComment &&
      (method === "PATCH" || method === "DELETE"));

  if (!validMethod) {
    return failure(
      405,
      "VALIDATION_ERROR",
      "Phương thức không được hỗ trợ.",
    );
  }

  const authorization =
    request.headers.get("authorization");

  const hasAuthorization =
    /^Bearer \S+$/.test(authorization ?? "");

  if (method !== "GET" && !hasAuthorization) {
    return failure(
      401,
      "UNAUTHORIZED",
      "Vui lòng đăng nhập.",
    );
  }

  const apiUrl = process.env.API_URL?.trim();

  if (!apiUrl) {
    return failure(
      503,
      "SERVICE_UNAVAILABLE",
      "Kết nối API chưa được cấu hình.",
    );
  }

  try {
    const id = path[0].toLowerCase();

    const target = new URL(
      `/api/comments/${encodeURIComponent(id)}${
        isReplies ? "/replies" : ""
      }`,
      apiUrl,
    );

    target.search = new URL(request.url).search;

    const response = await fetch(target, {
      method,
      headers: {
        Accept: "application/json",
        ...(hasAuthorization
          ? { Authorization: authorization! }
          : {}),
        ...(method === "PATCH"
          ? { "Content-Type": "application/json" }
          : {}),
      },
      body:
        method === "PATCH"
          ? await request.text()
          : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });

    return new Response(await response.text(), {
      status: response.status,
      headers: {
        "Content-Type":
          response.headers.get("content-type") ??
          "application/json",
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return failure(
      502,
      "SERVICE_UNAVAILABLE",
      "Không thể kết nối đến API.",
    );
  }
}