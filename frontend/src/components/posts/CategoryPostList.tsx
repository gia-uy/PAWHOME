"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Filter, LayoutGrid, List, MapPin, Search, X } from "lucide-react";
import CreatePostLink from "@/components/layout/CreatePostLink";
import { Button, EmptyState, ErrorMessage, LoadingSpinner } from "@/components/ui";
import { provinces, getWards } from "@/lib/locations";
import { postTypeLabels, speciesLabels } from "@/lib/post-presentation";
import type { ApiResponse, Paged, PostDto, PostListQuery, PostType } from "@/types/post";
import { PostCard } from "./PostCard";

const categories = {
  lost: {
    title: "Thú cưng thất lạc",
    description: "Những bé đang được chủ tìm kiếm. Nếu bạn từng nhìn thấy bé, hãy bình luận hoặc liên hệ ngay với người đăng.",
    action: "Đăng bài thất lạc",
    active: "Đang tìm kiếm",
    completed: "Đã tìm thấy",
    color: "text-danger",
    banner: "bg-secondary-soft lg:bg-[url('/images/banners/banner-lost.svg')]",
  },
  found: {
    title: "Thú cưng tìm chủ",
    description: "Các bé đi lạc đã được người tốt bụng tìm thấy. Nếu đây là bé nhà bạn, hãy liên hệ để đối chiếu và nhận lại.",
    action: "Đăng bài tìm chủ",
    active: "Đang tìm chủ",
    completed: "Đã về với chủ",
    color: "text-primary-dark",
    banner: "bg-primary-soft lg:bg-[url('/images/banners/banner-found.svg')]",
  },
  adoption: {
    title: "Thú cưng cần nhận nuôi",
    description: "Các bé đang chờ một mái nhà mới. Bấm “Liên hệ” để trò chuyện trực tiếp với người đăng – không thu phí nhận nuôi.",
    action: "Đăng bài nhận nuôi",
    active: "Đang tìm người nhận nuôi",
    completed: "Đã được nhận nuôi",
    color: "text-success",
    banner: "bg-success-soft lg:bg-[url('/images/banners/banner-adoption.svg')]",
  },
} satisfies Record<PostType, {
  title: string;
  description: string;
  action: string;
  active: string;
  completed: string;
  color: string;
  banner: string;
}>;

const inputClass = "min-w-0 w-full rounded-input border border-border bg-card px-3 py-3 font-sans text-sm text-text outline-none focus:ring-2 focus:ring-primary disabled:bg-background disabled:text-text-muted";
const labelClass = "flex min-w-0 flex-col gap-2 text-sm font-semibold";
const categoryTypes = ["lost", "found", "adoption"] as const;

function CategoryHero({ type, activeCount }: { type: PostType; activeCount?: number }) {
  const category = categories[type];

  return (
    <section className={`${category.banner} bg-[length:auto_100%] bg-right bg-no-repeat`}>
      <div className="mx-auto flex min-h-[290px] max-w-[1440px] flex-col justify-center px-4 py-9 sm:px-6 lg:px-20">
        <nav aria-label="Đường dẫn" className="mb-5 flex items-center gap-2 font-sans text-sm text-text-muted">
          <Link href="/" className="hover:underline">Trang chủ</Link>
          <span aria-hidden="true">›</span>
          <span aria-current="page" className={category.color}>{postTypeLabels[type]}</span>
        </nav>
        <div className="flex flex-wrap items-center gap-3 lg:max-w-[66%]">
          <h1 className="font-heading text-[32px] font-extrabold leading-tight text-text sm:text-[40px]">{category.title}</h1>
          {activeCount !== undefined && (
            <span className={`inline-flex items-center gap-1.5 rounded-full bg-card px-3 py-1 text-xs font-semibold ${category.color}`}>
              <span className="size-2 rounded-full bg-current" aria-hidden="true" />
              {activeCount} bài đang hoạt động
            </span>
          )}
        </div>
        <p className="mt-5 max-w-[680px] font-sans text-sm leading-relaxed text-text sm:text-base lg:max-w-[60%]">{category.description}</p>
        <div className="mt-4">
          <CreatePostLink label={category.action} className="inline-flex items-center justify-center gap-2 rounded-full bg-primary-dark px-5 py-3 font-sans text-sm font-semibold text-white transition-colors hover:bg-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50" />
        </div>
      </div>
    </section>
  );
}

function CategoryFilters({
  type, query, onApply, onReset,
}: {
  type: PostType;
  query: PostListQuery;
  onApply: (params: URLSearchParams) => void;
  onReset: () => void;
}) {
  const category = categories[type];
  const [city, setCity] = useState(query.city ?? "");
  const [area, setArea] = useState(query.area ?? "");
  const wards = getWards(city);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const params = new URLSearchParams();
    for (const key of ["keyword", "species", "city", "area", "status"]) {
      const value = String(data.get(key) ?? "").trim();
      if (value) params.set(key, value);
    }
    params.set("sort", query.sort ?? "newest");
    onApply(params);
  }

  return (
    <form onSubmit={submit} className="flex min-w-0 flex-col gap-6 rounded-3xl border border-border bg-card p-6 text-text">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-heading text-xl font-extrabold"><Filter size={20} aria-hidden="true" /> Bộ lọc</h2>
        <button type="button" onClick={onReset} className="font-sans text-sm font-medium text-primary-dark hover:underline">Xóa lọc</button>
      </div>
      <label className="relative block">
        <span className="sr-only">Từ khóa</span>
        <Search size={18} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
        <input className={`${inputClass} pl-10`} name="keyword" maxLength={100} defaultValue={query.keyword ?? ""} placeholder="Tên, đặc điểm thú cưng..." />
      </label>
      <nav aria-label="Loại bài đăng" className="flex flex-col gap-3">
        <h3 className="font-sans text-sm font-bold">Loại bài đăng</h3>
        {categoryTypes.map((item) => (
          <Link key={item} href={`/${item}`} aria-current={type === item ? "page" : undefined} className="flex items-center gap-3 text-sm hover:text-primary-dark">
            <span aria-hidden="true" className={`size-5 rounded-full ${type === item ? "border-[6px] border-primary bg-card" : "border border-border bg-card"}`} />
            {postTypeLabels[item]}
          </Link>
        ))}
      </nav>
      <fieldset>
        <legend className="mb-3 font-sans text-sm font-bold">Loài thú cưng</legend>
        <div className="flex flex-wrap gap-2">
          {[["", "Tất cả"], ...Object.entries(speciesLabels)].map(([value, label]) => (
            <label key={value} className="relative cursor-pointer">
              <input type="radio" name="species" value={value} defaultChecked={(query.species ?? "") === value} className="peer sr-only" />
              <span className="block rounded-full border border-border px-3.5 py-2 text-sm peer-checked:border-text peer-checked:bg-text peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-primary">{label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 font-sans text-sm font-bold">Khu vực</legend>
        <label className={labelClass}>
          <span>Tỉnh/ thành phố</span>
          <div className="relative">
            <MapPin size={17} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
            <select name="city" value={city} onChange={(event) => { setCity(event.target.value); setArea(""); }} className={`${inputClass} pl-9`}>
              <option value="">Tất cả tỉnh/ thành</option>
              {provinces.map((province) => <option key={province.code} value={province.code}>{province.name}</option>)}
            </select>
          </div>
        </label>
        <label className={labelClass}>
          <span>Xã/ phường</span>
          <select name="area" value={area} disabled={!city} onChange={(event) => setArea(event.target.value)} className={inputClass}>
            <option value="">{city ? "Tất cả khu vực" : "Chọn tỉnh/thành trước"}</option>
            {wards.map((ward) => <option key={ward.code} value={ward.code}>{ward.name}</option>)}
          </select>
        </label>
      </fieldset>
      <fieldset>
        <legend className="mb-3 font-sans text-sm font-bold">Trạng thái</legend>
        <div className="flex flex-col gap-3">
          {[["active", category.active], ["completed", category.completed], ["all", "Tất cả"]].map(([value, label]) => (
            <label key={value} className="flex cursor-pointer items-center gap-2.5 text-sm">
              <input type="radio" name="status" value={value} defaultChecked={(query.status ?? "active") === value} className="size-[18px] shrink-0 accent-primary" />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <button type="submit" className="rounded-full bg-text px-4 py-3 font-sans text-sm font-semibold text-white transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2">Áp dụng bộ lọc</button>
    </form>
  );
}

function CategoryPagination({ page, totalPages, onPageChange }: { page: number; totalPages: number; onPageChange: (page: number) => void }) {
  if (totalPages <= 1) return null;
  const current = Math.max(1, Math.min(page, totalPages));
  const pages = [...new Set([1, current - 1, current, current + 1, totalPages].filter((value) => value >= 1 && value <= totalPages))].sort((a, b) => a - b);
  const base = "flex size-10 shrink-0 items-center justify-center rounded-button border border-border font-sans text-sm transition-colors focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50";
  return (
    <nav aria-label="Phân trang" className="flex flex-wrap items-center justify-center gap-2">
      <button type="button" aria-label="Trang trước" disabled={current <= 1} onClick={() => onPageChange(current - 1)} className={`${base} bg-card hover:bg-primary-soft`}><ChevronLeft size={18} /></button>
      {pages.map((value, index) => (
        <div key={value} className="flex items-center gap-2">
          {index > 0 && value - pages[index - 1] > 1 && <span aria-hidden="true" className="px-1 text-text-muted">…</span>}
          <button type="button" aria-label={`Trang ${value}`} aria-current={value === current ? "page" : undefined} onClick={() => onPageChange(value)} className={`${base} ${value === current ? "bg-primary-dark text-white" : "bg-card hover:bg-primary-soft"}`}>{value}</button>
        </div>
      ))}
      <button type="button" aria-label="Trang tiếp theo" disabled={current >= totalPages} onClick={() => onPageChange(current + 1)} className={`${base} bg-card hover:bg-primary-soft`}><ChevronRight size={18} /></button>
    </nav>
  );
}

type CategoryListProps = {
  type: PostType;
  query: PostListQuery;
  result: ApiResponse<Paged<PostDto>> | null;
  filterKey: string;
  onApply: (params: URLSearchParams) => void;
  onReset: () => void;
  onChangeQuery: (query: PostListQuery) => void;
  onRetry?: () => void;
};

export default function CategoryPostList({ type, query, result, filterKey, onApply, onReset, onChangeQuery, onRetry }: CategoryListProps) {
  const [view, setView] = useState<"grid" | "list">("grid");
  const category = categories[type];
  const chips: { label: string; remove: Partial<PostListQuery> }[] = [];
  if (query.keyword) chips.push({ label: query.keyword, remove: { keyword: undefined } });
  if (query.species) chips.push({ label: speciesLabels[query.species], remove: { species: undefined } });
  if (query.city) chips.push({ label: provinces.find((item) => item.code === query.city)?.name ?? query.city, remove: { city: undefined, area: undefined } });
  if (query.area) chips.push({ label: getWards(query.city).find((item) => item.code === query.area)?.name ?? query.area, remove: { area: undefined } });
  if (query.status === "completed") chips.push({ label: category.completed, remove: { status: "active" } });
  if (query.status === "all") chips.push({ label: "Tất cả trạng thái", remove: { status: "active" } });
  const activeCount = result?.success && !query.keyword && !query.species && !query.city && !query.area && (query.status ?? "active") === "active"
    ? result.data.total : undefined;

  return (
    <>
      <CategoryHero type={type} activeCount={activeCount} />
      <section className="mx-auto grid w-full max-w-[1440px] grid-cols-1 items-start gap-8 px-4 pb-16 pt-9 sm:px-6 lg:grid-cols-[260px_minmax(0,1fr)] lg:px-12 xl:grid-cols-[300px_minmax(0,1fr)] xl:px-20">
        <aside className="min-w-0">
          <CategoryFilters key={filterKey} type={type} query={query} onApply={onApply} onReset={onReset} />
        </aside>
        <div className="flex min-w-0 flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 font-sans text-sm">
              {result?.success && <p aria-live="polite" className="text-text-muted">Hiển thị <strong className="ml-1 text-text">{result.data.total} kết quả</strong></p>}
              {chips.map((chip) => (
                <button key={Object.keys(chip.remove).join(",")} type="button" onClick={() => onChangeQuery({ ...query, ...chip.remove, page: 1 })} aria-label={`Bỏ bộ lọc ${chip.label}`} className="inline-flex max-w-full items-center gap-1 rounded-full bg-primary-soft px-2.5 py-1 text-xs text-primary-dark">
                  <span className="truncate">{chip.label}</span><X size={12} className="shrink-0" aria-hidden="true" />
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-1 rounded-xl border border-border bg-card px-3 py-2.5 text-sm">
                <span className="text-text-muted">Sắp xếp:</span>
                <select className="min-w-0 bg-transparent text-text" value={query.sort ?? "newest"} onChange={(event) => onChangeQuery({ ...query, sort: event.target.value === "oldest" ? "oldest" : "newest", page: 1 })}>
                  <option value="newest">Mới nhất</option>
                  <option value="oldest">Cũ nhất</option>
                </select>
              </label>
              {([["grid", LayoutGrid, "Dạng lưới"], ["list", List, "Dạng danh sách"]] as const).map(([value, Icon, label]) => (
                <button key={value} type="button" aria-label={label} aria-pressed={view === value} onClick={() => setView(value)} className={`flex size-10 items-center justify-center rounded-xl border border-border focus-visible:ring-2 focus-visible:ring-primary ${view === value ? "bg-text text-white" : "bg-card text-text hover:bg-primary-soft"}`}><Icon size={18} aria-hidden="true" /></button>
              ))}
            </div>
          </div>
          {!result ? <LoadingSpinner label="Đang tải bài đăng..." /> : !result.success ? (
            <div className="flex flex-col items-center gap-3">
              <ErrorMessage message={result.errors?.map((error) => error.message).join(" ") || result.message} onRetry={result.code === "VALIDATION_ERROR" ? undefined : onRetry} />
              {result.code === "VALIDATION_ERROR" && <Button variant="outline" onClick={onReset}>Đặt lại bộ lọc</Button>}
            </div>
          ) : (
            <>
              {result.data.items.length === 0 ? (
                <EmptyState title="Không tìm thấy bài đăng" description="Thử đổi từ khóa hoặc bộ lọc." action={<Button variant="outline" onClick={onReset}>Đặt lại bộ lọc</Button>} />
              ) : (
                <div className={view === "grid" ? "grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3" : "grid grid-cols-1 gap-4"}>
                  {result.data.items.map((post) => <PostCard key={post._id} post={post} layout={view === "grid" ? "category-grid" : "category-list"} />)}
                </div>
              )}
              <CategoryPagination page={result.data.page} totalPages={result.data.totalPages} onPageChange={(page) => onChangeQuery({ ...query, page })} />
              {result.data.page > result.data.totalPages && result.data.total > 0 && <Button variant="outline" onClick={() => onChangeQuery({ ...query, page: 1 })}>Về trang đầu</Button>}
            </>
          )}
        </div>
      </section>
    </>
  );
}
