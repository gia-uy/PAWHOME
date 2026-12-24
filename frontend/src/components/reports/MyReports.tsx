"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Flag, RefreshCw } from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import { getMyReports } from "@/services/reportService";
import { getApi } from "@/lib/apiClient";
import type { ReportDto } from "@/types/remaining";
import { Button, Pagination } from "@/components/ui";

type ReportFilter = "all" | ReportDto["status"];

type PublicPostSummary = {
  title: string;
  type: "lost" | "found" | "adoption";
};

type ReportRow = ReportDto & {
  post: PublicPostSummary | null;
};

type ListRequest = {
  page: number;
  revision: number;
};

type ListResult = {
  request: ListRequest;
  account: string;
  items: ReportRow[];
  total: number;
  totalPages: number;
  error: string;
};

const statusLabels = {
  pending: "Chờ xử lý",
  resolved: "Đã xử lý",
  rejected: "Từ chối",
};

const statusClasses = {
  pending: "bg-accent text-text",
  resolved: "bg-primary-soft text-primary-dark",
  rejected: "bg-secondary-soft text-danger",
};

const reasonLabels = {
  misleading: "Thông tin sai lệch",
  scam: "Lừa đảo",
  inappropriate: "Nội dung không phù hợp",
  animal_abuse: "Ngược đãi động vật",
  spam: "Spam",
  commercial: "Quảng cáo thương mại",
  other: "Lý do khác",
};

const postTypeLabels = {
  lost: "Thất lạc",
  found: "Tìm chủ",
  adoption: "Nhận nuôi",
};

const filters: {
  value: ReportFilter;
  label: string;
}[] = [
  { value: "all", label: "Tất cả" },
  { value: "pending", label: "Chờ xử lý" },
  { value: "resolved", label: "Đã xử lý" },
  { value: "rejected", label: "Từ chối" },
];

const dateFormatter = new Intl.DateTimeFormat("vi-VN", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "Asia/Ho_Chi_Minh",
});

async function loadPublicPost(
  postId: string,
): Promise<PublicPostSummary | null> {
  try {
    const result = await getApi<PublicPostSummary>(
      `/posts/${encodeURIComponent(postId)}`,
      true,
    );

    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

export function MyReports() {
  const auth = useAuth();
  const account = auth.user?.email ?? "";

  const [filter, setFilter] =
    useState<ReportFilter>("all");

  const [request, setRequest] =
    useState<ListRequest>({
      page: 1,
      revision: 0,
    });

  const [result, setResult] =
    useState<ListResult | null>(null);

  const current =
    result?.request === request &&
    result.account === account
      ? result
      : null;

  const loading =
    auth.isAuthenticated && current === null;

  const items = current?.items ?? [];
  const total = current?.total ?? 0;
  const totalPages = current?.totalPages ?? 0;
  const error = current?.error ?? "";

  useEffect(() => {
    if (!auth.isAuthenticated || !account) return;

    let active = true;

    async function load() {
      try {
        const response = await getMyReports(request.page);

        if (!active) return;

        if (!response.success) {
          setResult({
            request,
            account,
            items: [],
            total: 0,
            totalPages: 0,
            error: response.message,
          });

          return;
        }

        if (
          request.page > 1 &&
          request.page > response.data.totalPages
        ) {
          setRequest((previous) => ({
            page: Math.max(
              1,
              response.data.totalPages,
            ),
            revision: previous.revision + 1,
          }));

          return;
        }

        const postIds = [
          ...new Set(
            response.data.items.map(
              (item) => item.postId,
            ),
          ),
        ];

        const summaries = new Map(
          await Promise.all(
            postIds.map(async (postId) => {
              const post = await loadPublicPost(postId);

              return [postId, post] as const;
            }),
          ),
        );

        if (!active) return;

        setResult({
          request,
          account,

          items: response.data.items.map(
            (item) => ({
              ...item,
              post:
                summaries.get(item.postId) ?? null,
            }),
          ),

          total: response.data.total,
          totalPages: response.data.totalPages,
          error: "",
        });
      } catch {
        if (!active) return;

        setResult({
          request,
          account,
          items: [],
          total: 0,
          totalPages: 0,
          error:
            "Không thể tải báo cáo. Vui lòng thử lại.",
        });
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, [auth.isAuthenticated, account, request]);

  function refresh() {
    setRequest((previous) => ({
      page: 1,
      revision: previous.revision + 1,
    }));
  }

  function countFor(value: ReportFilter) {
    return value === "all"
      ? items.length
      : items.filter(
          (item) => item.status === value,
        ).length;
  }

  const filteredItems =
    filter === "all"
      ? items
      : items.filter(
          (item) => item.status === filter,
        );

  return (
    <section
      id="bao-cao"
      className="min-w-0 space-y-5 rounded-card border border-border bg-white p-5 sm:p-7 lg:p-9"
      aria-labelledby="my-reports-heading"
      aria-busy={auth.isLoading || loading}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1
            id="my-reports-heading"
            className="font-heading text-3xl font-bold"
          >
            Báo cáo của tôi
          </h1>

          <p className="mt-1 text-sm text-text-muted">
            Theo dõi trạng thái các báo cáo vi phạm bạn đã gửi.
          </p>
        </div>

        {auth.isAuthenticated && (
          <Button
            type="button"
            variant="outline"
            disabled={loading}
            onClick={refresh}
          >
            <RefreshCw
              size={16}
              aria-hidden="true"
              className="mr-2"
            />
            Làm mới
          </Button>
        )}
      </div>

      {auth.isLoading ? (
        <p role="status">Đang kiểm tra phiên đăng nhập…</p>
      ) : !auth.isAuthenticated ? (
        <div className="rounded-input border border-border bg-background p-6">
          <p>Bạn cần đăng nhập để xem báo cáo của mình.</p>

          <Link
            href="/login?returnTo=%2Fprofile%23bao-cao"
            className="mt-3 inline-block font-bold text-primary-dark underline"
          >
            Đăng nhập
          </Link>
        </div>
      ) : loading ? (
        <div
          role="status"
          className="space-y-3"
        >
          <p className="text-sm text-text-muted">
            Đang tải báo cáo…
          </p>

          {[1, 2, 3].map((index) => (
            <div
              key={index}
              aria-hidden="true"
              className="h-28 animate-pulse rounded-card bg-background"
            />
          ))}
        </div>
      ) : error ? (
        <div
          role="alert"
          className="rounded-input border border-danger bg-secondary-soft p-4 text-sm"
        >
          <p>{error}</p>

          <button
            type="button"
            onClick={refresh}
            className="mt-2 font-bold underline"
          >
            Thử lại
          </button>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            {filters.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={filter === option.value}
                onClick={() =>
                  setFilter(option.value)
                }
                className={
                  filter === option.value
                    ? "min-h-10 rounded-full border border-primary bg-primary-soft px-5 py-2 text-sm font-bold text-primary-dark"
                    : "min-h-10 rounded-full border border-border bg-white px-5 py-2 text-sm font-semibold transition-colors hover:bg-background"
                }
              >
                {option.label} ({countFor(option.value)})
              </button>
            ))}
          </div>

          {totalPages > 1 && (
            <p className="text-xs text-text-muted">
              Bộ lọc và số lượng trong các tab áp dụng cho
              trang hiện tại. Tổng cộng {total} báo cáo.
            </p>
          )}

          {filteredItems.length === 0 ? (
            <div className="flex min-h-52 flex-col items-center justify-center rounded-card border border-dashed border-border bg-background p-6 text-center">
              <Flag
                size={30}
                aria-hidden="true"
                className="mb-3 text-primary"
              />

              <h2 className="font-heading text-lg font-bold">
                {total === 0
                  ? "Bạn chưa có báo cáo nào"
                  : "Không có báo cáo phù hợp trên trang này"}
              </h2>

              <p className="mt-1 text-sm text-text-muted">
                {total === 0
                  ? "Các báo cáo bạn gửi sẽ xuất hiện tại đây."
                  : "Thử chọn trạng thái khác hoặc chuyển trang."}
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {filteredItems.map((item) => (
                <li
                  key={item._id}
                  className="min-w-0 rounded-card border border-border bg-background p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      {item.post ? (
                        <Link
                          href={`/posts/${item.postId}`}
                          className="break-words font-bold hover:text-primary-dark hover:underline"
                        >
                          {item.post.title}
                        </Link>
                      ) : (
                        <h2 className="break-words font-bold">
                          Bài đăng #{item.postId.slice(-6)}
                        </h2>
                      )}

                      <p className="mt-1 text-sm text-text-muted">
                        {item.post &&
                          `${postTypeLabels[item.post.type]} · `}

                        Gửi lúc{" "}
                        {dateFormatter.format(
                          new Date(item.createdAt),
                        )}
                      </p>
                    </div>

                    <span
                      className={`min-w-28 rounded-full px-4 py-1.5 text-center text-xs font-bold ${statusClasses[item.status]}`}
                    >
                      {statusLabels[item.status]}
                    </span>
                  </div>

                  <p className="mt-3 break-words text-sm">
                    Lý do: {reasonLabels[item.reason]}
                  </p>

                  {item.description && (
                    <p className="mt-1 break-words text-sm text-text-muted">
                      Mô tả: {item.description}
                    </p>
                  )}

                  {item.resolutionNote && (
                    <p className="mt-2 whitespace-pre-wrap break-words text-sm text-text-muted">
                      Ghi chú xử lý: {item.resolutionNote}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}

          {totalPages > 1 && (
            <Pagination
              page={request.page}
              totalPages={totalPages}
              onPageChange={(page) => {
                setRequest((previous) => ({
                  page,
                  revision: previous.revision + 1,
                }));
              }}
            />
          )}
        </>
      )}
    </section>
  );
}