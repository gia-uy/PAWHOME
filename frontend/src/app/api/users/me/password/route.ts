export async function PATCH(request: Request) {
  const apiUrl = process.env.API_URL;
  if (!apiUrl) return Response.json({ success: false, data: null, message: "Kết nối API chưa được cấu hình.", code: "SERVICE_UNAVAILABLE", errors: [] }, { status: 503 });
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) {
    return Response.json({ success: false, data: null, message: "Vui lòng đăng nhập.", code: "UNAUTHORIZED", errors: [] }, { status: 401 });
  }
  try {
    const response = await fetch(new URL("/api/users/me/password", apiUrl), {
      method: "PATCH", headers: { Authorization: authorization, "Content-Type": "application/json" },
      body: await request.text(), cache: "no-store", signal: AbortSignal.timeout(15_000),
    });
    return new Response(await response.text(), { status: response.status,
      headers: { "Content-Type": response.headers.get("content-type") ?? "application/json", "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ success: false, data: null, message: "Không thể kết nối đến API.", code: "SERVICE_UNAVAILABLE", errors: [] }, { status: 502 });
  }
}
