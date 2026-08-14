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
  className,
}) => {
  const isActive = currentSortKey === sortKey;
  return (
    <th
      className={`cursor-pointer select-none ${className || ""}`}
      onClick={() => onSort(sortKey)}
      aria-sort={
        isActive
          ? sortDirection === "asc"
            ? "ascending"
            : "descending"
          : "none"
      }
    >
      <span className="inline-flex items-center gap-1">
        {label}
        <span className="text-xs opacity-70">
          {isActive ? (sortDirection === "asc" ? "▲" : "▼") : "⇅"}
        </span>
      </span>
    </th>
  );
};

export default SortableTh;
