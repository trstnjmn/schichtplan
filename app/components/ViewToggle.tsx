"use client";

import React from "react";

export type ViewMode = "grid" | "list";

interface ViewToggleProps {
  viewMode: ViewMode;
  onChange: (mode: ViewMode) => void;
}

const ViewToggle: React.FC<ViewToggleProps> = ({ viewMode, onChange }) => {
  return (
    <div className="join">
      <button
        className={`btn btn-sm join-item ${viewMode === "grid" ? "btn-primary" : "btn-outline"}`}
        onClick={() => onChange("grid")}
        title="Kartenansicht"
      >
        Karten
      </button>
      <button
        className={`btn btn-sm join-item ${viewMode === "list" ? "btn-primary" : "btn-outline"}`}
        onClick={() => onChange("list")}
        title="Listenansicht"
      >
        Liste
      </button>
    </div>
  );
};

export default ViewToggle;
