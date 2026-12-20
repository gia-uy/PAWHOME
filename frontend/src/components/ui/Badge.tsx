import type { HTMLAttributes, ReactNode } from "react";

export type BadgeVariant =
  | "default"
  | "success"
  | "warning"
  | "danger";

export interface BadgeProps
  extends HTMLAttributes<HTMLSpanElement> {
  children: ReactNode;
  variant?: BadgeVariant;
}

const variantClasses: Record<BadgeVariant, string> = {
  default: "bg-primary-soft text-primary-dark",
  success: "bg-success-soft text-success",
  warning: "bg-cream text-text",
  danger: "bg-danger/10 text-danger",
};

export default function Badge({
  children,
  variant = "default",
  className = "",
  ...props
}: BadgeProps) {
  return (
    <span
      {...props}
      className={`
        inline-flex items-center justify-center
        rounded-full px-3 py-1
        font-sans text-xs font-bold
        ${variantClasses[variant]}
        ${className}
      `}
    >
      {children}
    </span>
  );
}
