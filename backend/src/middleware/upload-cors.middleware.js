export function uploadCors(req, res, next) {
  const origin = req.get("origin");
  if (!origin) return next();
  res.vary("Origin");
  let allowedOrigin;
  try { allowedOrigin = new URL(process.env.FRONTEND_URL).origin; } catch { allowedOrigin = null; }
  if (origin !== allowedOrigin) {
    if (req.method === "OPTIONS") return res.sendStatus(403);
    return next();
  }
  res.set("Access-Control-Allow-Origin", origin);
  res.set("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
  res.set("Access-Control-Allow-Headers", "Authorization, Content-Type");
  res.set("Access-Control-Max-Age", "600");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  return next();
}
