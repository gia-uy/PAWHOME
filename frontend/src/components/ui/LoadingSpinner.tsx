export interface LoadingSpinnerProps {
  label?: string;
}

export default function LoadingSpinner({
  label,
}: LoadingSpinnerProps) {
  return (
    <div
      role="status"
      aria-label={label ?? "Đang tải"}
      className="inline-flex items-center gap-2 font-sans text-sm text-text-muted"
    >
      <span
        aria-hidden="true"
        className="h-5 w-5 animate-spin rounded-full border-2 border-primary/30 border-t-primary"
      />

      {label && <span>{label}</span>}
    </div>
  );
}
