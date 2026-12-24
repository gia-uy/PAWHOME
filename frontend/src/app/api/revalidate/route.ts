import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

function failure(
  status: number,
  code: string,
  message: string,
  errors?: { field: string; message: string }[]
) {
  return NextResponse.json(
    {
      success: false,
      data: null,
      code,
      message,
      ...(errors ? { errors } : {}),
    },
    { status }
  );
}

export async function POST(request: Request) {
  const secret = process.env.REVALIDATION_SECRET;

  if (!secret?.trim()) {
    return failure(
      500,
      "INTERNAL_ERROR",
      "Chưa cấu hình revalidation."
    );
  }

  // Kiểm tra Bearer token.
  const authorization =
    request.headers.get("authorization") ?? "";

  const received = Buffer.from(authorization);
  const expected = Buffer.from(`Bearer ${secret}`);

  if (
    received.length !== expected.length ||
    !timingSafeEqual(received, expected)
  ) {
    return failure(
      401,
      "UNAUTHORIZED",
      "Không có quyền thực hiện revalidation."
    );
  }

  // Kiểm tra JSON body.
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return failure(
  400,
  "VALIDATION_ERROR",
  "Dữ liệu JSON không hợp lệ.",
  [{ field: "body", message: "JSON không hợp lệ." }]
);
  }

  if (
    typeof body !== "object" ||
    body === null ||
    Array.isArray(body) ||
    Object.keys(body).length !== 1 ||
    !("tag" in body) ||
    body.tag !== "posts"
  ) {
    return failure(
  400,
  "VALIDATION_ERROR",
  "Chỉ chấp nhận tag posts.",
  [{ field: "tag", message: "Tag phải là posts." }]
);
  }

  try {
    // Vô hiệu hóa cache của danh sách bài đăng.
    revalidateTag("posts", { expire: 0 });

    return NextResponse.json({
      success: true,
      data: {
        tag: "posts",
        revalidated: true,
      },
      message: "Revalidation thành công.",
    });
  } catch {
    console.error("[revalidate] Revalidation failed.");

    return failure(
      500,
      "INTERNAL_ERROR",
      "Không thể thực hiện revalidation."
    );
  }
}