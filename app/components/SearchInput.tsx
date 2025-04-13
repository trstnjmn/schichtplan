import React from 'react';

interface SearchInputProps {
    searchTerm: string;
    setSearchTerm: React.Dispatch<React.SetStateAction<string>>;
    placeholder: string;
}

const SearchInput: React.FC<SearchInputProps> = ({ searchTerm, setSearchTerm, placeholder }) => {
    return (
        <div className="flex items-center mb-2">
            <input
                type="text"
                id="searchInput"
                placeholder={placeholder}
                className="input input-bordered w-full max-w-xs"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
            />
        </div>
    );
};

export default SearchInput;