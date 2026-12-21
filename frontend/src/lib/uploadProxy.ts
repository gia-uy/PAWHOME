const failure = (status: number, code: string, message: string) => Response.json(
  { success: false, data: null, message, code, errors: [] },
  { status, headers: { "Cache-Control": "no-store" } },
);

export async function uploadProxy(request: Request, path: string[]): Promise<Response> {
  const apiUrl = process.env.API_URL;
  if (!apiUrl) return failure(503, "SERVICE_UNAVAILABLE", "Kết nối API chưa được cấu hình.");
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) return failure(401, "UNAUTHORIZED", "Vui lòng đăng nhập.");
  if (path.some((part) => !/^[a-f\d]{24}$/i.test(part) && part !== "access")) return failure(400, "VALIDATION_ERROR", "Đường dẫn không hợp lệ.");
  try {
    const target = new URL(`/api/uploads/${path.map(encodeURIComponent).join("/")}`, apiUrl);
    const response = await fetch(target, { method: request.method, headers: { Authorization: authorization }, cache: "no-store", signal: AbortSignal.timeout(15_000) });
    return new Response(await response.text(), { status: response.status, headers: { "Content-Type": response.headers.get("content-type") ?? "application/json", "Cache-Control": "no-store" } });
  } catch {
    return failure(502, "SERVICE_UNAVAILABLE", "Không thể kết nối đến API.");
  }
}
