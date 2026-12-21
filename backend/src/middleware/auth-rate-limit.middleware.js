import { AppError } from "../utils/appError.js";
import { createHash } from "node:crypto";

const attempts = new Map();
const WINDOW_MS = 60_000;
const MAX_REQUESTS = 5;

export function rateLimitVerificationResend(req, res, next) {
  const now = Date.now();
  // Browser traffic reaches Express through Next Proxy, where req.ip is shared.
  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const key = email && email.length <= 254
    ? `email:${createHash("sha256").update(email).digest("hex")}`
    : `invalid:${req.ip || req.socket.remoteAddress || "unknown"}`;
  if (attempts.size > 10_000) {
    for (const [address, entry] of attempts) {
      if (now - entry.startedAt >= WINDOW_MS) attempts.delete(address);
    }
    if (attempts.size > 10_000) attempts.delete(attempts.keys().next().value);
  }
  const previous = attempts.get(key);
  const entry = !previous || now - previous.startedAt >= WINDOW_MS
    ? { startedAt: now, count: 0 } : previous;
  entry.count += 1;
  attempts.set(key, entry);
  if (entry.count > MAX_REQUESTS) return next(new AppError(429, "RATE_LIMIT_EXCEEDED", "Bạn đã yêu cầu quá nhiều lần. Vui lòng thử lại sau."));
  return next();
}

export const rateLimitPasswordResetRequest = rateLimitVerificationResend;
