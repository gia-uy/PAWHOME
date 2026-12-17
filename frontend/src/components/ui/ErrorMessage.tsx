import { AlertCircle } from "lucide-react";
import Button from "./Button";

export interface ErrorMessageProps {
  message: string;
  onRetry?: () => void;
}

export default function ErrorMessage({
  message,
  onRetry,
}: ErrorMessageProps) {
  return (
    <div
      role="alert"
      className="flex w-full flex-col items-center justify-center gap-3 rounded-card border border-danger/20 bg-danger/5 px-4 py-8 text-center"
    >
      <AlertCircle
        size={32}
        className="text-danger"
        aria-hidden="true"
      />

      <p className="font-sans text-sm text-text">
        {message}
      </p>

      {onRetry && (
        <Button
          variant="outline"
          onClick={onRetry}
        >
          Thử lại
        </Button>
      )}
    </div>
  );
}
