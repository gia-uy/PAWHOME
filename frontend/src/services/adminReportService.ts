import { deleteApi, getApi, patchApi } from "@/lib/apiClient";
import type { AdminReport, Paged, ReportReason, ReportStatus } from "@/types/remaining";

export function getAdminReports(filters: {
  reason: ReportReason | "all";
  status: ReportStatus | "all";
  page: number;
  from?: string;
  to?: string;
}) {
  const query = new URLSearchParams({ reason: filters.reason, status: filters.status, page: String(filters.page), limit: "20" });
  if (filters.from) query.set("from", filters.from);
  if (filters.to) query.set("to", filters.to);
  return getApi<Paged<AdminReport>>(`/admin/reports?${query}`);
}

export function getAdminReport(id: string) { return getApi<AdminReport>(`/admin/reports/${id}`); }
export function processAdminReport(id: string, status: "resolved" | "rejected", action: "none" | "hide_post" | "delete_post", resolutionNote: string) {
  return patchApi<AdminReport>(`/admin/reports/${id}`, { status, action, resolutionNote: resolutionNote.trim() || null });
}
export function deleteAdminReport(id: string) { return deleteApi<{ reportId: string; deleted: true }>(`/admin/reports/${id}`); }
