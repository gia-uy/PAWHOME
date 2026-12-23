/**
 * PawHome - Admin Content API Proxy
 * TV1-12 (Uy)
 */

type AdminContentResource = "posts" | "comments";

const OBJECT_ID = /^[a-fA-F0-9]{24}$/;

function failure(
  status: number,
  code: string,
  message: string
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
    }
  );
}

export async function adminContentProxy(
  request: Request,
  resource: AdminContentResource,
  id?: string,
  visibility = false
): Promise<Response> {
  const apiUrl = process.env.API_URL;

  if (!apiUrl) {
    return failure(
      503,
      "SERVICE_UNAVAILABLE",
      "Kết nối API chưa được cấu hình."
    );
  }

  const authorization =
    request.headers.get("authorization");

  if (
    !authorization ||
    !/^Bearer [^\s]+$/.test(authorization)
  ) {
    return failure(
      401,
      "UNAUTHORIZED",
      "Vui lòng đăng nhập."
    );
  }

  if (
    id !== undefined &&
    !OBJECT_ID.test(id)
  ) {
    return failure(
      400,
      "VALIDATION_ERROR",
      "ID không hợp lệ."
    );
  }

  const method = request.method;

  const isList =
    method === "GET" &&
    id === undefined &&
    !visibility;

  const isVisibilityUpdate =
    method === "PATCH" &&
    resource === "posts" &&
    id !== undefined &&
    visibility;

  const isDelete =
    method === "DELETE" &&
    id !== undefined &&
    !visibility;

  if (
    !isList &&
    !isVisibilityUpdate &&
    !isDelete
  ) {
    return failure(
      405,
      "METHOD_NOT_ALLOWED",
      "Thao tác không được hỗ trợ."
    );
  }

  try {
    const normalizedId = id?.toLowerCase();

    const target = new URL(
      `/api/admin/${resource}` +
        (normalizedId ? `/${normalizedId}` : "") +
        (visibility ? "/visibility" : ""),
      apiUrl
    );

    if (isList) {
      target.search = new URL(request.url).search;
    }

    const headers: Record<string, string> = {
      Authorization: authorization,
    };

    if (isVisibilityUpdate) {
      headers["Content-Type"] = "application/json";
    }

    const response = await fetch(target, {
      method,
      headers,

      body: isVisibilityUpdate
        ? await request.text()
        : undefined,

      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(15_000),
    });

    return new Response(
      await response.text(),
      {
        status: response.status,
        headers: {
          "Content-Type":
            response.headers.get("content-type") ??
            "application/json",

          "Cache-Control": "no-store",
        },
      }
    );
  } catch {
    return failure(
      502,
      "SERVICE_UNAVAILABLE",
      "Không thể kết nối đến API."
    );
  }
}
