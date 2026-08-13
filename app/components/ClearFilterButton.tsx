"use client";

import React from "react";

interface ClearFilterButtonProps {
  onClick: () => void;
  title?: string;
}

const ClearFilterButton: React.FC<ClearFilterButtonProps> = ({
  onClick,
  title = "Filter zurücksetzen",
}) => {
  return (
    <div className="flex flex-warp items-center">
      <button
        className="btn btn-outline btn-sm"
        onClick={onClick}
        title={title}
        aria-label={title}
      >
        <span className="icon-[tabler--x] size-5"></span>
      </button>
    </div>
  );
};

export default ClearFilterButton;
