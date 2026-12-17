import {
  forwardRef,
  useId,
  type InputHTMLAttributes,
} from "react";

export interface InputProps
  extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      id,
      label,
      error,
      disabled = false,
      required = false,
      type = "text",
      className = "",
      "aria-describedby": ariaDescribedBy,
      "aria-invalid": ariaInvalid,
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const errorId = `${inputId}-error`;

    const describedBy =
      [ariaDescribedBy, error ? errorId : undefined]
        .filter(Boolean)
        .join(" ") || undefined;

    const inputClasses = `
      w-full rounded-input border bg-card px-4 py-3
      font-sans text-sm text-text
      placeholder:text-text-muted
      transition-colors
      focus-visible:outline-none focus-visible:ring-2
      focus-visible:ring-primary focus-visible:ring-offset-2
      disabled:cursor-not-allowed disabled:opacity-60
      ${error ? "border-danger" : "border-border"}
      ${className}
    `;

    return (
      <div className="flex w-full flex-col gap-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className="font-sans text-sm font-semibold text-text"
          >
            {label}
            {required && (
              <span className="ml-1 text-danger">*</span>
            )}
          </label>
        )}

        <input
          {...props}
          ref={ref}
          id={inputId}
          type={type}
          disabled={disabled}
          required={required}
          aria-invalid={error ? true : ariaInvalid}
          aria-describedby={describedBy}
          className={inputClasses}
        />

        {error && (
          <p
            id={errorId}
            role="alert"
            className="font-sans text-xs text-danger"
          >
            {error}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = "Input";

export default Input;
