"use client";

import React from "react";
import { useI18n } from "@/app/lib/i18n";

interface ClearFilterButtonProps {
  onClick: () => void;
  title?: string;
}

const ClearFilterButton: React.FC<ClearFilterButtonProps> = ({
  onClick,
  title,
}) => {
  const { t } = useI18n();
  const label = title || t("filter.resetFilters");

  return (
    <div className="flex flex-warp items-center">
      <button
        className="btn btn-outline btn-sm"
        onClick={onClick}
        title={label}
        aria-label={label}
      >
        <span className="icon-[tabler--x] size-5"></span>
      </button>
    </div>
  );
};

export default ClearFilterButton;
