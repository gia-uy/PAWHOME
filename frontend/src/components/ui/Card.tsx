import type {
  HTMLAttributes,
  ReactNode,
} from "react";

export interface CardProps
  extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export default function Card({
  children,
  className = "",
  ...props
}: CardProps) {
  return (
    <div
      {...props}
      className={`
        rounded-card border border-border
        bg-card p-4 shadow-sm
        ${className}
      `}
    >
      {children}
    </div>
  );
}
