const availableEndpoints = new Set(["register", "verify-email", "resend-verification", "login", "refresh", "logout", "forgot-password", "reset-password"]);

type Context = { params: Promise<{ endpoint: string }> };

function unavailable(message: string, status = 503) {
  return Response.json({ success: false, data: null, message, code: "SERVICE_UNAVAILABLE", errors: [] }, { status });
}

export async function POST(request: Request, { params }: Context) {
  const { endpoint } = await params;
  if (!availableEndpoints.has(endpoint)) {
    return Response.json({ success: false, data: null, message: "Không tìm thấy đường dẫn yêu cầu.", code: "NOT_FOUND", errors: [] }, { status: 404 });
  }

  const apiUrl = process.env.API_URL;
  if (!apiUrl) return unavailable("Kết nối API chưa được cấu hình.");

  let target: URL;
  try { target = new URL(`/api/auth/${endpoint}`, apiUrl); }
  catch { return unavailable("Kết nối API chưa được cấu hình hợp lệ."); }

  const sessionMutation = endpoint === "refresh" || endpoint === "logout";
  const requestOrigin = request.headers.get("origin");
  const localOrigin = new URL(request.url).origin;
  if (sessionMutation && requestOrigin && requestOrigin !== localOrigin) {
    return Response.json({ success: false, data: null, message: "Nguồn yêu cầu không hợp lệ.", code: "FORBIDDEN", errors: [] }, { status: 403 });
  }

  try {
    const response = await fetch(target, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(sessionMutation ? { Origin: localOrigin, Cookie: request.headers.get("cookie") ?? "" } : {}),
      },
      body: await request.text(),
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    const body = await response.text();
    const headers = new Headers({ "Content-Type": response.headers.get("Content-Type") ?? "application/json", "Cache-Control": "no-store" });
    const setCookie = response.headers.get("set-cookie");
    if (setCookie) headers.set("Set-Cookie", setCookie);
    return new Response(body, {
      status: response.status,
      headers,
    });
  } catch {
    return unavailable("Không thể kết nối đến API. Vui lòng thử lại sau.", 502);
  }
}
