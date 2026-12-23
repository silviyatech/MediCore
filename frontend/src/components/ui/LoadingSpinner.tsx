
import { Loader2 } from "lucide-react";

interface LoadingSpinnerProps {
  message?: string;
  fullScreen?: boolean;
}

function LoadingSpinner({
  message = "Loading...",
  fullScreen = false,
}: LoadingSpinnerProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 ${
        fullScreen ? "min-h-screen" : "py-10"
      }`}
    >
      <Loader2
        size={32}
        className="animate-spin text-[#267653]"
      />

      <p className="text-sm font-medium text-[#718078]">
        {message}
      </p>
    </div>
  );
}

export default LoadingSpinner;
