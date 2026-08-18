"use client";

import React from "react";
import { SortDirection } from "@/app/lib/useSortable";

interface SortableThProps {
  label: string;
  sortKey: string;
  currentSortKey: string | null;
  sortDirection: SortDirection;
  onSort: (key: string) => void;
  className?: string;
}

const SortableTh: React.FC<SortableThProps> = ({
  label,
  sortKey,
  currentSortKey,
  sortDirection,
  onSort,
  className = "",
}) => {
  const isActive = currentSortKey === sortKey;

  return (
    <th
      className={`select-none ${className}`}
      aria-sort={
        isActive
          ? sortDirection === "asc"
            ? "ascending"
            : "descending"
          : "none"
      }
    >
      <button
        type="button"
        className="inline-flex items-center gap-1 cursor-pointer w-full text-left font-inherit focus:outline-none"
        onClick={() => onSort(sortKey)}
      >
        <span>{label}</span>
        <span className="text-xs opacity-70" aria-hidden="true">
          {isActive ? (sortDirection === "asc" ? "▲" : "▼") : "⇅"}
        </span>
      </button>
    </th>
  );
};

export default SortableTh;
