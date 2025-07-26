import React from 'react';

interface SearchInputProps {
    searchTerm: string;
    setSearchTerm: React.Dispatch<React.SetStateAction<string>>;
    placeholder: string;
}

const SearchInput: React.FC<SearchInputProps> = ({ searchTerm, setSearchTerm, placeholder }) => {
    return (
        <div className='relative'>
            <input
                type='text'
                id='searchInput'
                placeholder={placeholder}
                className='input ps-8'
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
            />
            <span
                className='icon-[tabler--search] text-base-content absolute start-3 top-1/2 size-4 shrink-0 -translate-y-1/2'></span>
        </div>
    );
};

export default SearchInput;