import {
  forwardRef,
  useId,
  type SelectHTMLAttributes,
} from "react";

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps
  extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: SelectOption[];
  placeholder?: string;
}

const Select = forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      id,
      label,
      error,
      options,
      placeholder,
      disabled = false,
      className = "",
      "aria-describedby": ariaDescribedBy,
      "aria-invalid": ariaInvalid,
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const selectId = id ?? generatedId;
    const errorId = `${selectId}-error`;

    const describedBy =
      [ariaDescribedBy, error ? errorId : undefined]
        .filter(Boolean)
        .join(" ") || undefined;

    const selectClasses = `
      w-full rounded-input border bg-card px-4 py-3
      font-sans text-sm text-text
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
            htmlFor={selectId}
            className="font-sans text-sm font-semibold text-text"
          >
            {label}
            {props.required && (
              <span className="ml-1 text-danger">*</span>
            )}
          </label>
        )}

        <select
          {...props}
          ref={ref}
          id={selectId}
          disabled={disabled}
          aria-invalid={error ? true : ariaInvalid}
          aria-describedby={describedBy}
          className={selectClasses}
        >
          {placeholder && (
            <option value="">{placeholder}</option>
          )}

          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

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

Select.displayName = "Select";

export default Select;
