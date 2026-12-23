"use client";

import { Suspense, useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { Button, EmptyState, ErrorMessage, LoadingSpinner, Pagination } from "@/components/ui";
import { provinces, getWards } from "@/lib/locations";
import { speciesLabels, postTypeLabels } from "@/lib/post-presentation";
import { getMockPosts, getMockPostCounts, parsePostListQuery, toPostSearchParams } from "@/services/postMockService";
import type { ApiResponse, Paged, PostDto, PostListQuery, PostType } from "@/types/post";
import { PostCard } from "./PostCard";
import CategoryPostList from "./CategoryPostList";
import { getApi } from "@/lib/apiClient";

interface PostListPageProps {
  type?: PostType;
  variant?: "home" | "category";
  initialResult?: ApiResponse<Paged<PostDto>>;
  initialCounts?: Record<"all" | PostType, number>;
}

function PostQuerySync({
  onChange,
}: {
  onChange: (query: string) => void;
}) {
  const searchParams = useSearchParams();
  const rawQuery = searchParams.toString();

  useEffect(() => {
    onChange(rawQuery);
  }, [rawQuery, onChange]);

  return null;
}

const tabs = [
  { id: "all", label: "Tất cả" },
  { id: "lost", label: postTypeLabels.lost },
  { id: "found", label: postTypeLabels.found },
  { id: "adoption", label: postTypeLabels.adoption },
] as const;

const selectClass = "w-full min-w-0 rounded-input border border-border bg-white px-3 py-2.5 font-sans text-sm text-text outline-none focus:ring-2 focus:ring-primary";
const labelClass = "flex min-w-0 flex-col gap-1.5 font-sans text-sm font-semibold text-text";

function PostFilters({
  query, onApply, onReset,
}: {
  query: PostListQuery;
  onApply: (params: URLSearchParams) => void;
  onReset: () => void;
}) {
  const [city, setCity] = useState(query.city ?? "");
  const [area, setArea] = useState(query.area ?? "");
  const wards = useMemo(() => getWards(city), [city]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const params = new URLSearchParams();
    for (const key of ["keyword", "species", "city", "area", "status", "sort"]) {
      const value = String(data.get(key) ?? "").trim();
      if (value) params.set(key, value);
    }
    onApply(params);
  }

  return (
    <form onSubmit={submit} className="grid grid-cols-1 gap-4 rounded-2xl border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-3">
      <label className={labelClass}>
        Từ khóa
        <input className={selectClass} name="keyword" maxLength={100} defaultValue={query.keyword ?? ""} placeholder="Tên hoặc đặc điểm thú cưng" />
      </label>
      <label className={labelClass}>
        Loài
        <select className={selectClass} name="species" defaultValue={query.species ?? ""}>
          <option value="">Tất cả</option>
          {Object.entries(speciesLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <label className={labelClass}>
        Tỉnh/ Thành phố
        <select className={selectClass} name="city" value={city} onChange={(event) => { setCity(event.target.value); setArea(""); }}>
          <option value="">Tất cả tỉnh/ thành</option>
          {provinces.map((province) => <option key={province.code} value={province.code}>{province.name}</option>)}
        </select>
      </label>
      <label className={labelClass}>
        Xã/ phường
        <select className={selectClass} name="area" value={area} disabled={!city} onChange={(event) => setArea(event.target.value)}>
          <option value="">{city ? "Tất cả khu vực" : "Chọn tỉnh/thành trước"}</option>
          {wards.map((ward) => <option key={ward.code} value={ward.code}>{ward.name}</option>)}
        </select>
      </label>
      <label className={labelClass}>
        Trạng thái
        <select className={selectClass} name="status" defaultValue={query.status ?? "active"}>
          <option value="active">Đang hoạt động</option>
          <option value="completed">Đã hoàn thành</option>
          <option value="all">Tất cả</option>
        </select>
      </label>
      <label className={labelClass}>
        Sắp xếp
        <select className={selectClass} name="sort" defaultValue={query.sort ?? "newest"}>
          <option value="newest">Mới nhất</option>
          <option value="oldest">Cũ nhất</option>
        </select>
      </label>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2 lg:col-span-3">
        <Button type="submit"><Search size={16} aria-hidden="true" /> Áp dụng bộ lọc</Button>
        <Button type="button" variant="outline" onClick={onReset}>Đặt lại</Button>
      </div>
    </form>
  );
}

export function PostListPage({
  type,
  variant = "category",
  initialResult,
  initialCounts,
}: PostListPageProps) {
  const router = useRouter();

  const [rawQuery, setRawQuery] = useState("");
  const parsed = useMemo(() => parsePostListQuery(new URLSearchParams(rawQuery), type), [rawQuery, type]);
  const query: PostListQuery = parsed.success ? parsed.data : { type, status: "active", sort: "newest", page: 1, limit: 12 };
  const [retry, setRetry] = useState(0);
const [formVersion, setFormVersion] = useState(0);

const isDefaultQuery =
  parsed.success &&
  !query.keyword &&
  !query.species &&
  !query.city &&
  !query.area &&
  query.type === type &&
  query.status === "active" &&
  query.sort === "newest" &&
  query.page === 1 &&
  query.limit === 12;

const useServerInitial =
  initialResult !== undefined && isDefaultQuery;

const source =
  initialResult === undefined ? "mock" : "server";

const requestKey =
  `${source}:${type ?? "all"}:${rawQuery}:${retry}`;

const [response, setResponse] = useState<{
  key: string;
  result: ApiResponse<Paged<PostDto>>;
} | null>(null);

useEffect(() => {
  if (useServerInitial) return;

  let current = true;

  const request: Promise<ApiResponse<Paged<PostDto>>> =
    !parsed.success
      ? Promise.resolve(parsed)
      : initialResult !== undefined ||
    process.env.NODE_ENV === "production"
  ? getApi<Paged<PostDto>>(
      `/posts?${toPostSearchParams(parsed.data).toString()}`,
      true
    )
  : getMockPosts(parsed.data);

  request
    .then((result) => {
      if (current) {
        setResponse({ key: requestKey, result });
      }
    })
    .catch(() => {
      if (current) {
        setResponse({
          key: requestKey,
          result: {
            success: false,
            data: null,
            code: "INTERNAL_ERROR",
            message: "Không thể tải danh sách bài đăng.",
          },
        });
      }
    });

  return () => {
    current = false;
  };
}, [parsed, requestKey, useServerInitial, initialResult]);

const result = useServerInitial
  ? initialResult
  : response?.key === requestKey
    ? response.result
    : null;

const hasCountFilters =
  Boolean(
    query.keyword ||
    query.species ||
    query.city ||
    query.area
  ) || query.status !== "active";

const useInitialCounts =
  !hasCountFilters && initialCounts !== undefined;

const countQueryKey =
  variant === "home" &&
  !type &&
  parsed.success &&
  initialResult !== undefined &&
  !useInitialCounts
    ? toPostSearchParams({
        ...parsed.data,
        type: undefined,
        page: 1,
        limit: 1,
        sort: "newest",
      }).toString()
    : null;

const [countResponse, setCountResponse] = useState<{
  key: string;
  counts: Record<"all" | PostType, number>;
} | null>(null);

useEffect(() => {
  if (countQueryKey === null) return;

  let current = true;

  async function loadCounts() {
    const types = [
      "all",
      "lost",
      "found",
      "adoption",
    ] as const;

    try {
      const results = await Promise.all(
        types.map(async (postType) => {
          const params = new URLSearchParams(
            countQueryKey!
          );

          if (postType !== "all") {
            params.set("type", postType);
          }

          return getApi<Paged<PostDto>>(
            `/posts?${params.toString()}`
          );
        })
      );

      const [all, lost, found, adoption] = results;

      if (
        current &&
        all.success &&
        lost.success &&
        found.success &&
        adoption.success
      ) {
        setCountResponse({
          key: countQueryKey!,
          counts: {
            all: all.data.total,
            lost: lost.data.total,
            found: found.data.total,
            adoption: adoption.data.total,
          },
        });
      } else if (current) {
        setCountResponse(null);
      }
    } catch {
      if (current) {
        setCountResponse(null);
      }
    }
  }

  void loadCounts();

  return () => {
    current = false;
  };
}, [countQueryKey, retry]);

const counts =
  !parsed.success
    ? undefined
    : initialResult === undefined
      ? getMockPostCounts(query)
      : useInitialCounts
        ? initialCounts
        : countResponse?.key === countQueryKey
          ? countResponse.counts
          : undefined;
  const home = variant === "home";
  const heading = type ? postTypeLabels[type] : "Bài đăng mới nhất";

  function navigate(params: URLSearchParams) {
    const path = home ? "/" : type ? `/${type}` : "/";
    const search = params.toString();
    router.push(`${path}${search ? `?${search}` : ""}${home ? "#latest-posts" : ""}`);
  }

  function changeQuery(next: PostListQuery) {
    navigate(toPostSearchParams(next, type));
  }

  function reset() {
    setFormVersion((version) => version + 1);
    navigate(new URLSearchParams());
  }

  function apply(params: URLSearchParams) {
    if (!type && query.type) params.set("type", query.type);
    if (query.limit && query.limit !== 12) params.set("limit", String(query.limit));
    navigate(params);
  }

  if (!home && type) {
    return (
      <>
        <Suspense fallback={null}>
          <PostQuerySync onChange={setRawQuery} />
        </Suspense>
        <CategoryPostList
          type={type}
          query={query}
          result={result}
          filterKey={`${rawQuery}:${formVersion}`}
          onApply={apply}
          onReset={reset}
          onChangeQuery={changeQuery}
          onRetry={
            useServerInitial
              ? () => router.refresh()
              : initialResult !== undefined
                ? undefined
                : () => setRetry((number) => number + 1)
          }
        />
      </>
    );
  }

  const Heading = home ? "h2" : "h1";

  return (
    <section id={home ? "latest-posts" : undefined} className="mx-auto flex w-full max-w-[1440px] scroll-mt-24 flex-col gap-6 px-4 py-12 sm:px-6 lg:px-20 lg:py-14">
      <Suspense fallback={null}>
      <PostQuerySync onChange={setRawQuery} />
    </Suspense>
      <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
        <div className="flex flex-col gap-1">
          <Heading className="font-heading text-2xl font-extrabold text-text sm:text-3xl">{heading}</Heading>
          {home && <p className="font-sans text-sm italic text-primary sm:text-[15px]">~ Cùng chung tay giúp các bé ~</p>}
        </div>
        {!type && (
          <div role="group" aria-label="Lọc bài đăng theo loại" className="flex flex-wrap items-center gap-2">
            {tabs.map((tab) => {
              const active = (query.type ?? "all") === tab.id;
              return (
                <button key={tab.id} type="button" aria-pressed={active}
                  onClick={() => changeQuery({ ...query, type: tab.id === "all" ? undefined : tab.id, page: 1 })}
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 font-sans text-sm transition-colors ${active ? "bg-text font-semibold text-white" : "border border-border bg-white font-medium text-text hover:bg-primary-soft"}`}>
                  {tab.label}
                  <span className={`rounded-full px-2 py-0.5 font-sans text-[11px] font-bold ${active ? "bg-primary-dark text-white" : "bg-background text-text-muted"}`}>
                    {counts?.[tab.id] ?? "—"}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {!home && (
  <PostFilters key={`${rawQuery}:${formVersion}`} query={query} onApply={apply} onReset={reset} />
)}

      {!result ? (
        <LoadingSpinner label="Đang tải bài đăng..." />
      ) : !result.success ? (
        <div className="flex flex-col items-center gap-3">
          <ErrorMessage message={result.errors?.map((error) => error.message).join(" ") || result.message}
            onRetry={
              result.code === "VALIDATION_ERROR"
                ? undefined
                  : useServerInitial
                ? () => router.refresh()
                  : initialResult !== undefined
                ? undefined
                  : () => setRetry((number) => number + 1)
                      } />
          {result.code === "VALIDATION_ERROR" && <Button variant="outline" onClick={reset}>Đặt lại bộ lọc</Button>}
        </div>
      ) : (
        <>
          <p aria-live="polite" className="font-sans text-sm text-text-muted">{result.data.total} bài đăng</p>
          {result.data.items.length === 0 ? (
            <EmptyState title="Không tìm thấy bài đăng" description="Thử đổi từ khóa hoặc bộ lọc."
              action={<Button variant="outline" onClick={reset}>Đặt lại bộ lọc</Button>} />
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
              {result.data.items.map((post) => <PostCard key={post._id} post={post} />)}
            </div>
          )}
          {result.data.totalPages > 1 && (
            <Pagination page={Math.min(result.data.page, result.data.totalPages)} totalPages={result.data.totalPages}
              onPageChange={(page) => changeQuery({ ...query, page })} />
          )}
          {result.data.page > result.data.totalPages && result.data.total > 0 && (
            <Button variant="outline" onClick={() => changeQuery({ ...query, page: 1 })}>Về trang đầu</Button>
          )}
        </>
      )}
    </section>


  );
}
