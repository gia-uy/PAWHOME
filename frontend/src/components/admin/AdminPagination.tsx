"use client";

import {
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

interface AdminPaginationProps {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  itemLabel: string;
  disabled?: boolean;
  onPageChange: (page: number) => void;
}

export default function AdminPagination({
  page,
  limit,
  total,
  totalPages,
  itemLabel,
  disabled = false,
  onPageChange,
}: AdminPaginationProps) {
  const first = total === 0
    ? 0
    : (page - 1) * limit + 1;

  const last = Math.min(page * limit, total);

  const startPage = Math.max(
    1,
    Math.min(page - 1, totalPages - 2)
  );

  const pages = Array.from(
    {
      length: Math.min(3, totalPages),
    },
    (_, index) => startPage + index
  );

  const buttonClass = `
    flex size-8 items-center justify-center
    rounded-lg border border-border
    text-sm transition-colors
    focus-visible:outline-none
    focus-visible:ring-2 focus-visible:ring-primary
    disabled:cursor-not-allowed
    disabled:opacity-40
  `;

  return (
    <div
      className="flex flex-wrap items-center
        justify-between gap-3 px-5 py-4"
    >
      <p
        className="text-xs text-text-muted"
        aria-live="polite"
      >
        Hiển thị {first}–{last} /{" "}
        {total.toLocaleString("vi-VN")} {itemLabel}
      </p>

      {totalPages > 1 && (
        <nav
          aria-label="Phân trang"
          className="flex items-center gap-1.5"
        >
          <button
            type="button"
            aria-label="Trang trước"
            disabled={disabled || page <= 1}
            onClick={() => onPageChange(page - 1)}
            className={`${buttonClass}
              hover:bg-primary-soft`}
          >
            <ChevronLeft size={14} />
          </button>

          {pages.map((number) => (
            <button
              key={number}
              type="button"
              disabled={disabled}
              aria-current={
                page === number ? "page" : undefined
              }
              onClick={() => onPageChange(number)}
              className={`${buttonClass} ${
                page === number
                  ? "border-text bg-text text-white"
                  : "bg-card hover:bg-primary-soft"
              }`}
            >
              {number}
            </button>
          ))}

          <button
            type="button"
            aria-label="Trang tiếp theo"
            disabled={
              disabled || page >= totalPages
            }
            onClick={() => onPageChange(page + 1)}
            className={`${buttonClass}
              hover:bg-primary-soft`}
          >
            <ChevronRight size={14} />
          </button>
        </nav>
      )}
    </div>
  );
}