
import type { ReactNode } from "react";

type BadgeVariant =
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "neutral"
  | "primary";

interface StatusBadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
  size?: "sm" | "md";
  dot?: boolean;
  className?: string;
}

function StatusBadge({
  children,
  variant = "neutral",
  size = "md",
  dot = false,
  className = "",
}: StatusBadgeProps) {
  const variants: Record<BadgeVariant, string> = {
    success: "bg-green-100 text-green-800",
    warning: "bg-amber-100 text-amber-800",
    danger: "bg-red-100 text-red-800",
    info: "bg-blue-100 text-blue-800",
    neutral: "bg-gray-100 text-gray-700",
    primary: "bg-[#DCEBDD] text-[#164B36]",
  };

  const dotColors: Record<BadgeVariant, string> = {
    success: "bg-green-600",
    warning: "bg-amber-600",
    danger: "bg-red-600",
    info: "bg-blue-600",
    neutral: "bg-gray-500",
    primary: "bg-[#267653]",
  };

  const sizes = {
    sm: "px-2 py-0.5 text-xs",
    md: "px-2.5 py-1 text-xs",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-medium ${variants[variant]} ${sizes[size]} ${className}`}
    >
      {dot && (
        <span
          className={`h-1.5 w-1.5 rounded-full ${dotColors[variant]}`}
        />
      )}

      {children}
    </span>
  );
}

export default StatusBadge;
