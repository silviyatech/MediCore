
import { forwardRef, type InputHTMLAttributes } from "react";
import { AlertCircle } from "lucide-react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      label,
      error,
      helperText,
      leftIcon,
      id,
      className = "",
      ...props
    },
    ref
  ) => {
    const inputId = id || props.name;

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-sm font-medium text-[#26352D]"
          >
            {label}
            {props.required && (
              <span className="ml-1 text-red-500">*</span>
            )}
          </label>
        )}

        <div className="relative">
          {leftIcon && (
            <div className="absolute inset-y-0 left-3 flex items-center text-[#718078]">
              {leftIcon}
            </div>
          )}

          <input
            ref={ref}
            id={inputId}
            className={`w-full rounded-lg border bg-white px-4 py-2.5 text-sm text-[#26352D] outline-none transition-all placeholder:text-[#9AA79F] focus:border-[#267653] focus:ring-2 focus:ring-[#267653]/15 disabled:cursor-not-allowed disabled:bg-[#F1F7F1] ${
              leftIcon ? "pl-10" : ""
            } ${
              error
                ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                : "border-[#E3EBE4]"
            } ${className}`}
            {...props}
          />
        </div>

        {error ? (
          <p className="flex items-center gap-1 text-xs text-red-600">
            <AlertCircle size={14} />
            {error}
          </p>
        ) : helperText ? (
          <p className="text-xs text-[#718078]">{helperText}</p>
        ) : null}
      </div>
    );
  }
);

Input.displayName = "Input";

export default Input;
