"use client";

import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { provinces } from "@/lib/locations";
import {
  Search,
  FileText,
  PawPrint,
  MapPin,
  ChevronDown,
} from "lucide-react";

export default function QuickSearch() {
  const router = useRouter();

  function search(event: FormEvent<HTMLFormElement>) {
  event.preventDefault();

  const form = new FormData(event.currentTarget);
  const params = new URLSearchParams();

  for (const key of ["keyword", "type", "species", "city"]) {
    const value = String(form.get(key) ?? "").trim();

    if (value) params.set(key, value);
  }

  const query = params.toString();
  const href = `/${query ? `?${query}` : ""}#latest-posts`;

  router.push(href, { scroll: false });

  document.getElementById("latest-posts")?.scrollIntoView({
    behavior: "smooth",
    block: "start",
  });
}

  return (
    <form
      action="/"
      onSubmit={search}
      method="GET"
      className="
        grid w-full grid-cols-1 gap-3
        rounded-[20px] bg-white p-4
        shadow-[0_12px_30px_rgba(28,43,71,0.14)]
        sm:grid-cols-2
        lg:grid-cols-[minmax(0,1fr)_180px_180px_200px_auto]
        lg:items-center lg:gap-3 lg:px-6 lg:py-4
      "
    >
      {/* Keyword */}
      <div className="flex min-w-0 items-center gap-2.5">
        <Search
          size={20}
          className="shrink-0 text-primary"
        />

        <input
          type="text"
          name="keyword"
          maxLength={100}
          placeholder="Bạn đang tìm bé nào? (vd: mèo vàng trắng)"
          aria-label="Tên hoặc đặc điểm thú cưng"
          className="
            min-w-0 w-full bg-transparent
            font-sans text-sm text-text
            outline-none placeholder:text-text-muted
          "
        />
      </div>

      {/* Post Type */}
      <label className="
        flex items-center gap-2.5 rounded-input
        bg-background px-3 py-2.5
      ">
        <FileText
          size={18}
          className="shrink-0 text-text-muted"
        />

        <span className="flex min-w-0 flex-1 flex-col">
          <span className="font-sans text-[11px] text-text-muted">
            Loại bài đăng
          </span>

          <select
            name="type"
            defaultValue=""
            className="
              w-full appearance-none bg-transparent
              font-sans text-sm font-semibold text-text
              outline-none
            "
          >
            <option value="">Tất cả</option>
            <option value="lost">Thất lạc</option>
            <option value="found">Tìm chủ</option>
            <option value="adoption">Nhận nuôi</option>
          </select>
        </span>

        <ChevronDown size={15} className="shrink-0 text-text-muted" />
      </label>

      {/* Species */}
      <label className="
        flex items-center gap-2.5 rounded-input
        bg-background px-3 py-2.5
      ">
        <PawPrint
          size={18}
          className="shrink-0 text-text-muted"
        />

        <span className="flex min-w-0 flex-1 flex-col">
          <span className="font-sans text-[11px] text-text-muted">
            Loài
          </span>

          <select
            name="species"
            defaultValue=""
            className="
              w-full appearance-none bg-transparent
              font-sans text-sm font-semibold text-text
              outline-none
            "
          >
            <option value="">Chó, mèo...</option>
            <option value="dog">Chó</option>
            <option value="cat">Mèo</option>
            <option value="bird">Chim</option>
            <option value="rabbit">Thỏ</option>
            <option value="hamster">Hamster</option>
            <option value="other">Khác</option>
          </select>
        </span>

        <ChevronDown size={15} className="shrink-0 text-text-muted" />
      </label>

      {/* Location */}
      <label className="
        flex items-center gap-2.5 rounded-input
        bg-background px-3 py-2.5
      ">
        <MapPin
          size={18}
          className="shrink-0 text-text-muted"
        />

        <span className="flex min-w-0 flex-1 flex-col">
          <span className="font-sans text-[11px] text-text-muted">
            Khu vực
          </span>

          <select
            name="city"
            defaultValue=""
            className="
              w-full appearance-none bg-transparent
              font-sans text-sm font-semibold text-text
              outline-none
            "
          >
            <option value="">Tất cả tỉnh/thành</option>
            {provinces.map((province) => (
              <option key={province.code} value={province.code}>{province.name}</option>
            ))}
          </select>
        </span>

        <ChevronDown size={15} className="shrink-0 text-text-muted" />
      </label>

      {/* Search Button */}
      <button
        type="submit"
        className="
          inline-flex items-center justify-center gap-2
          rounded-full bg-text px-6 py-3
          font-sans text-sm font-semibold text-white
          transition-colors hover:bg-primary-dark
          focus-visible:outline-none focus-visible:ring-2
          focus-visible:ring-primary focus-visible:ring-offset-2
        "
      >
        <Search size={17} />
        Tìm kiếm
      </button>
    </form>
  );
}
