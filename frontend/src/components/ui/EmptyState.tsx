import type { ReactNode } from "react";
import { Inbox } from "lucide-react";

export interface EmptyStateProps {
  title: string;
  description?: string;
  action?: ReactNode;
}

export default function EmptyState({
  title,
  description,
  action,
}: EmptyStateProps) {
  return (
    <div className="flex w-full flex-col items-center justify-center gap-3 px-4 py-12 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-soft text-primary">
        <Inbox size={30} aria-hidden="true" />
      </div>

      <h3 className="font-heading text-h3 text-text">
        {title}
      </h3>

      {description && (
        <p className="max-w-md font-sans text-sm leading-6 text-text-muted">
          {description}
        </p>
      )}

      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
