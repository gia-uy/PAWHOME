import { ChevronLeft, ChevronRight } from "lucide-react";
import Button from "./Button";

export interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export default function Pagination({
  page,
  totalPages,
  onPageChange,
}: PaginationProps) {
  if (totalPages <= 1) {
    return null;
  }

  const currentPage = Math.min(
    Math.max(page, 1),
    totalPages
  );

  const handlePrevious = () => {
    if (currentPage > 1) {
      onPageChange(currentPage - 1);
    }
  };

  const handleNext = () => {
    if (currentPage < totalPages) {
      onPageChange(currentPage + 1);
    }
  };

  return (
    <nav
      aria-label="Phân trang"
      className="flex items-center justify-center gap-4"
    >
      <Button
        variant="outline"
        disabled={currentPage <= 1}
        onClick={handlePrevious}
        aria-label="Trang trước"
        className="h-10 w-10 px-0"
      >
        <ChevronLeft size={18} aria-hidden="true" />
      </Button>

      <span
        aria-live="polite"
        className="font-sans text-sm text-text"
      >
        Trang{" "}
        <strong>{currentPage}</strong>
        {" / "}
        {totalPages}
      </span>

      <Button
        variant="outline"
        disabled={currentPage >= totalPages}
        onClick={handleNext}
        aria-label="Trang tiếp theo"
        className="h-10 w-10 px-0"
      >
        <ChevronRight size={18} aria-hidden="true" />
      </Button>
    </nav>
  );
}
