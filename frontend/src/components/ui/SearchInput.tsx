
import { Search, X } from "lucide-react";

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

function SearchInput({
  value,
  onChange,
  placeholder = "Search...",
  className = "",
}: SearchInputProps) {
  return (
    <div className={`relative w-full max-w-md ${className}`}>
      <Search
        size={18}
        className="absolute left-3 top-1/2 -translate-y-1/2 text-[#718078]"
      />

      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="w-full rounded-lg border border-[#E3EBE4] bg-white py-2.5 pl-10 pr-10 text-sm text-[#26352D] outline-none transition-all placeholder:text-[#9AA79F] focus:border-[#267653] focus:ring-2 focus:ring-[#267653]/15"
      />

      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="absolute right-3 top-1/2 -translate-y-1/2 text-[#718078] hover:text-[#164B36]"
        >
          <X size={17} />
        </button>
      )}
    </div>
  );
}

export default SearchInput;
