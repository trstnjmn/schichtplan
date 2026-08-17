"use client";

import React from "react";
import { useI18n } from "@/app/lib/i18n";

export type ViewMode = "grid" | "list";

interface ViewToggleProps {
  viewMode: ViewMode;
  onChange: (mode: ViewMode) => void;
}

const ViewToggle: React.FC<ViewToggleProps> = ({ viewMode, onChange }) => {
  const { t } = useI18n();

  return (
    <div className="join">
      <button
        className={`btn join-item ${viewMode === "grid" ? "btn-primary" : "btn-outline"}`}
        onClick={() => onChange("grid")}
        title={t("view.cardsView")}
      >
        {t("view.cards")}
      </button>
      <button
        className={`btn join-item ${viewMode === "list" ? "btn-primary" : "btn-outline"}`}
        onClick={() => onChange("list")}
        title={t("view.listView")}
      >
        {t("view.list")}
      </button>
    </div>
  );
};

export default ViewToggle;
