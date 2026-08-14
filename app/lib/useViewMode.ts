"use client";

import { useEffect, useState } from "react";

type ViewMode = "grid" | "list";

export function useViewMode(
  storageKey: string,
): [ViewMode, (mode: ViewMode) => void] {
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    if (typeof window === "undefined") return "grid";
    const stored = window.localStorage.getItem(storageKey);
    return stored === "list" || stored === "grid" ? stored : "grid";
  });

  useEffect(() => {
    window.localStorage.setItem(storageKey, viewMode);
  }, [storageKey, viewMode]);

  return [viewMode, setViewMode];
}
