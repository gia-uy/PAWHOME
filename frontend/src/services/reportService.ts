import { getApi, requestApi } from "@/lib/apiClient";
import type { ApiResult } from "@/types/auth";
import type { Paged, ReportDto, ReportReason } from "@/types/remaining";

export function createReport(postId: string, reason: ReportReason, description: string): Promise<ApiResult<ReportDto>> {
  return requestApi("/reports", { postId, reason, description: description.trim() || null });
}

export function getMyReports(page = 1): Promise<ApiResult<Paged<ReportDto>>> {
  return getApi(`/reports/mine?page=${page}`);
}
