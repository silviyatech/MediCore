
import { AlertTriangle, RefreshCw } from "lucide-react";

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
}

function ErrorState({
  title = "Something went wrong",
  message = "We couldn't load the requested information.",
  onRetry,
}: ErrorStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-red-100 bg-white px-6 py-12 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
        <AlertTriangle size={26} />
      </div>

      <h3 className="text-base font-semibold text-[#26352D]">
        {title}
      </h3>

      <p className="mt-2 max-w-sm text-sm text-[#718078]">
        {message}
      </p>

      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#164B36] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#267653]"
        >
          <RefreshCw size={16} />
          Try again
        </button>
      )}
    </div>
  );
}

export default ErrorState;
