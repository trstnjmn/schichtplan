import React from "react";

interface SearchInputProps {
  searchTerm: string;
  setSearchTerm: (value: string) => void;
  placeholder: string;
  id?: string;
}

const SearchInput: React.FC<SearchInputProps> = ({
  searchTerm,
  setSearchTerm,
  placeholder,
  id,
}) => {
  return (
    <div className="relative w-full">
      <input
        type="text"
        id={id || "searchInput"}
        placeholder={placeholder}
        aria-label={placeholder}
        className="input ps-8"
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
      />
      <span className="icon-[tabler--search] text-base-content absolute start-3 top-1/2 size-4 shrink-0 -translate-y-1/2"></span>
    </div>
  );
};

export default SearchInput;
