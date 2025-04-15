// Pagination.tsx
import React from 'react';

interface PaginationProps {
    itemsPerPage: number;
    totalItems: number;
    paginate: (pageNumber: number) => void;
    currentPage: number;
}

const Pagination: React.FC<PaginationProps> = ({ itemsPerPage, totalItems, paginate, currentPage }) => {
    const pageNumbers = [];

    for (let i = 1; i <= Math.ceil(totalItems / itemsPerPage); i++) {
        pageNumbers.push(i);
    }

    return (
        <nav className="flex items-center gap-x-1 mb-4">
            <div className="flex items-center gap-x-1">
                {pageNumbers.map(number => (
                    <button
                        key={number}
                        onClick={() => paginate(number)}
                        className={`btn btn-soft btn-square ${currentPage === number ? 'btn-active' : ''}`}
                    >
                        {number}
                    </button>
                ))}
            </div>
        </nav>

    );
};

export default Pagination;