// Pagination.tsx (Unverändert, da die Logik im Eltern-Komponente liegt)
import React from 'react';

interface PaginationProps {
    itemsPerPage: number;
    totalItems: number;
    paginate: (pageNumber: number) => void;
    currentPage: number;
}

const Pagination: React.FC<PaginationProps> = ({ itemsPerPage, totalItems, paginate, currentPage }) => {
    const totalPages = Math.ceil(totalItems / itemsPerPage);
    const pageNumbers: (number | string)[] = []; // Allow numbers and string for "..."

    // Define how many page numbers to show directly around the current page
    const maxPageButtonsToShow = 10; // Adjust this value as needed

    // Logic to generate page numbers with ellipses
    if (totalPages <= maxPageButtonsToShow) {
        // If total pages are few, show all of them
        for (let i = 1; i <= totalPages; i++) {
            pageNumbers.push(i);
        }
    } else {
        // Logic for showing ellipses
        const leftBoundary = Math.max(1, currentPage - Math.floor(maxPageButtonsToShow / 2));
        const rightBoundary = Math.min(totalPages, currentPage + Math.floor(maxPageButtonsToShow / 2));

        if (leftBoundary > 1) {
            pageNumbers.push(1);
            if (leftBoundary > 2) {
                pageNumbers.push('...');
            }
        }

        for (let i = leftBoundary; i <= rightBoundary; i++) {
            pageNumbers.push(i);
        }

        if (rightBoundary < totalPages) {
            if (rightBoundary < totalPages - 1) {
                pageNumbers.push('...');
            }
            pageNumbers.push(totalPages);
        }
    }

    const handlePageClick = (pageNumber: number) => {
        paginate(pageNumber);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    return (
        <nav className="flex items-center gap-x-1 my-4">
            <div className="flex items-center gap-x-1">
                {/* Previous Button */}
                <button
                    onClick={() => handlePageClick(currentPage - 1)}
                    className="btn btn-soft btn-square"
                    disabled={currentPage === 1}
                    aria-label="Previous page"
                >
                    <span className="icon-[tabler--chevron-left] size-5"></span> {/* Example icon */}
                </button>

                {/* Page Number Buttons */}
                {pageNumbers.map((number, index) => (
                    <React.Fragment key={index}> {/* Use index for key here, or a unique ID for "..." */}
                        {number === '...' ? (
                            <span className="btn btn-soft btn-square pointer-events-none">...</span>
                        ) : (
                            <button
                                onClick={() => handlePageClick(number as number)}
                                className={`btn btn-soft btn-square ${currentPage === number ? 'btn-active' : ''}`}
                                aria-current={currentPage === number ? 'page' : undefined}
                            >
                                {number}
                            </button>
                        )}
                    </React.Fragment>
                ))}

                {/* Next Button */}
                <button
                    onClick={() => handlePageClick(currentPage + 1)}
                    className="btn btn-soft btn-square"
                    disabled={currentPage === totalPages}
                    aria-label="Next page"
                >
                    <span className="icon-[tabler--chevron-right] size-5"></span> {/* Example icon */}
                </button>
            </div>
        </nav>
    );
};

export default Pagination;