/**
 * PawHome - Saved Post API Proxy
 * Contract v1.4, TV1-09 (Uy).
 */

const OBJECT_ID = /^[a-f\d]{24}$/i;

function failure(
  status: number,
  code: string,
  message: string,
) {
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

export async function savedPostProxy(
  request: Request,
  postId?: string,
): Promise<Response> {
  const method = request.method;

  if (
    postId !== undefined &&
    !OBJECT_ID.test(postId)
  ) {
    return failure(
      400,
      "VALIDATION_ERROR",
      "ID bài đăng không hợp lệ.",
    );
  }

  const allowed = postId === undefined
    ? method === "GET"
    : ["GET", "POST", "DELETE"].includes(method);

  if (!allowed) {
    return failure(
      405,
      "METHOD_NOT_ALLOWED",
      "Phương thức không được hỗ trợ.",
    );
  }

  const authorization =
    request.headers.get("authorization");

  if (
    !authorization ||
    !/^Bearer \S+$/i.test(authorization)
  ) {
    return failure(
      401,
      "UNAUTHORIZED",
      "Vui lòng đăng nhập.",
    );
  }

  const apiUrl = process.env.API_URL;

  if (!apiUrl) {
    return failure(
      503,
      "SERVICE_UNAVAILABLE",
      "Kết nối API chưa được cấu hình.",
    );
  }

  try {
    const target = new URL(
      postId === undefined
        ? "/api/saved-posts"
        : `/api/saved-posts/${encodeURIComponent(postId)}`,
      apiUrl,
    );

    if (method === "GET") {
      target.search = new URL(request.url).search;
    }

    const response = await fetch(target, {
      method,
      headers: {
        Authorization: authorization,
      },
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(15_000),
    });

    if (
      response.status >= 300 &&
      response.status < 400
    ) {
      return failure(
        502,
        "SERVICE_UNAVAILABLE",
        "Phản hồi API không hợp lệ.",
      );
    }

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