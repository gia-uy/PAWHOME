const failure = (status: number, code: string, message: string) => Response.json(
  { success: false, data: null, message, code, errors: [] },
  { status, headers: { "Cache-Control": "no-store" } },
);

export async function adminUserProxy(request: Request, id?: string, lock = false): Promise<Response> {
  const apiUrl = process.env.API_URL;
  if (!apiUrl) return failure(503, "SERVICE_UNAVAILABLE", "Kết nối API chưa được cấu hình.");
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) return failure(401, "UNAUTHORIZED", "Vui lòng đăng nhập.");
  if (id && !/^[a-f\d]{24}$/i.test(id)) return failure(400, "VALIDATION_ERROR", "Mã tài khoản không hợp lệ.");
  if ((request.method === "GET" && id) || (request.method === "PATCH" && (!id || !lock)) || (request.method === "DELETE" && (!id || lock))) {
    return failure(405, "METHOD_NOT_ALLOWED", "Thao tác không được hỗ trợ.");
  }
  try {
    const target = new URL(`/api/admin/users${id ? `/${id}` : ""}${lock ? "/lock" : ""}`, apiUrl);
    if (request.method === "GET") target.search = new URL(request.url).search;
    const response = await fetch(target, {
      method: request.method,
      headers: { Authorization: authorization, ...(request.method === "PATCH" ? { "Content-Type": "application/json" } : {}) },
      body: request.method === "PATCH" ? await request.text() : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    return new Response(await response.text(), {
      status: response.status,
      headers: { "Content-Type": response.headers.get("content-type") ?? "application/json", "Cache-Control": "no-store" },
    });
  } catch {
    return failure(502, "SERVICE_UNAVAILABLE", "Không thể kết nối đến API.");
  }
}
