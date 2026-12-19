import { ChevronLeft, ChevronRight } from "lucide-react";

export interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

const pageButtonClass = `
  inline-flex size-10 shrink-0
  items-center justify-center
  rounded-button border border-border
  bg-card p-0 text-text
  transition-colors hover:bg-primary-soft
  focus-visible:outline-none
  focus-visible:ring-2 focus-visible:ring-primary
  focus-visible:ring-offset-2
  disabled:cursor-not-allowed
  disabled:opacity-50
`;

export default function Pagination({
  page,
  totalPages,
  onPageChange,
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const currentPage = Math.min(
    Math.max(page, 1),
    totalPages,
  );

  return (
    <nav
      aria-label="Phân trang"
      className="flex items-center justify-center gap-4"
    >
      <button
        type="button"
        disabled={currentPage <= 1}
        onClick={() => onPageChange(currentPage - 1)}
        aria-label="Trang trước"
        className={pageButtonClass}
      >
        <ChevronLeft
          size={18}
          className="shrink-0"
          aria-hidden="true"
        />
      </button>

      <span
        aria-live="polite"
        className="font-sans text-sm text-text"
      >
        Trang <strong>{currentPage}</strong> / {totalPages}
      </span>

      <button
        type="button"
        disabled={currentPage >= totalPages}
        onClick={() => onPageChange(currentPage + 1)}
        aria-label="Trang tiếp theo"
        className={pageButtonClass}
      >
        <ChevronRight
          size={18}
          className="shrink-0"
          aria-hidden="true"
        />
      </button>
    </nav>
  );
}