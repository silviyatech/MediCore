
import type { HTMLAttributes, ReactNode } from "react";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  title?: string;
  subtitle?: string;
  children: ReactNode;
  headerAction?: ReactNode;
  padding?: "sm" | "md" | "lg";
}

function Card({
  title,
  subtitle,
  children,
  headerAction,
  padding = "md",
  className = "",
  ...props
}: CardProps) {
  const paddingStyles = {
    sm: "p-3",
    md: "p-5",
    lg: "p-6",
  };

  return (
    <div
      className={`rounded-xl border border-[#E3EBE4] bg-white shadow-sm ${className}`}
      {...props}
    >
      {(title || subtitle || headerAction) && (
        <div className="flex items-start justify-between gap-4 border-b border-[#E3EBE4] px-5 py-4">
          <div>
            {title && (
              <h3 className="text-base font-semibold text-[#26352D]">
                {title}
              </h3>
            )}

            {subtitle && (
              <p className="mt-1 text-sm text-[#718078]">
                {subtitle}
              </p>
            )}
          </div>

          {headerAction && <div>{headerAction}</div>}
        </div>
      )}

      <div className={paddingStyles[padding]}>
        {children}
      </div>
    </div>
  );
}

export default Card;
