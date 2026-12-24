"use server";

import type { ApiResult, UserProfile } from "@/types/auth";
import { profilePatchSchema } from "@/schemas/profile.schema";

type ProfilePatch = { name?: string; phone?: string | null; bio?: string | null; avatarId?: string | null; city?: string | null; area?: string | null };

export async function updateProfile(input: ProfilePatch, accessToken: string): Promise<ApiResult<UserProfile>> {
  const parsed = profilePatchSchema.safeParse(input);
  if (!parsed.success) return { success: false, data: null, code: "VALIDATION_ERROR", message: "Dữ liệu hồ sơ không hợp lệ.", errors: parsed.error.issues.map((issue) => ({ field: String(issue.path[0] ?? "profile"), message: issue.message })) };
  if (!accessToken || typeof accessToken !== "string") return { success: false, data: null, code: "UNAUTHORIZED", message: "Vui lòng đăng nhập.", errors: [] };
  const apiUrl = process.env.API_URL;
  if (!apiUrl) return { success: false, data: null, code: "SERVICE_UNAVAILABLE", message: "Kết nối API chưa được cấu hình.", errors: [] };
  try {
    const response = await fetch(new URL("/api/users/me", apiUrl), { method: "PATCH", headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" }, body: JSON.stringify(parsed.data), cache: "no-store", signal: AbortSignal.timeout(15_000) });
    const body: unknown = await response.json();
    if (body && typeof body === "object" && "success" in body && typeof body.success === "boolean") return body as ApiResult<UserProfile>;
  } catch { /* A neutral error is returned below. */ }
  return { success: false, data: null, code: "SERVICE_UNAVAILABLE", message: "Không thể cập nhật hồ sơ. Vui lòng thử lại.", errors: [] };
}
