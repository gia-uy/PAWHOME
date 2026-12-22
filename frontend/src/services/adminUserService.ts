import { deleteApi, getApi, patchApi } from "@/lib/apiClient";
import type { AdminUser, Paged } from "@/types/remaining";

export function getAdminUsers(keyword: string, locked: string, page: number) {
  const query = new URLSearchParams({ page: String(page), limit: "12" });
  if (keyword.trim()) query.set("keyword", keyword.trim());
  if (locked !== "all") query.set("isLocked", locked);
  return getApi<Paged<AdminUser>>(`/admin/users?${query}`);
}

export function setUserLock(id: string, isLocked: boolean) {
  return patchApi<AdminUser>(`/admin/users/${id}/lock`, { isLocked });
}

export function deleteUser(id: string) {
  return deleteApi<{ userId: string; deleted: true }>(`/admin/users/${id}`);
}
