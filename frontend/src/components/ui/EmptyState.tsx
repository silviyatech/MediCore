
import { Inbox } from "lucide-react";
import type { ReactNode } from "react";

interface EmptyStateProps {
  title?: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
}

function EmptyState({
  title = "No records found",
  description = "There is currently no data to display.",
  icon,
  action,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#DCEBDD] bg-white px-6 py-12 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#F1F7F1] text-[#267653]">
        {icon || <Inbox size={26} />}
      </div>

      <h3 className="text-base font-semibold text-[#26352D]">
        {title}
      </h3>

      <p className="mt-2 max-w-sm text-sm text-[#718078]">
        {description}
      </p>

      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export default EmptyState;
