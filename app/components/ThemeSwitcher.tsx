"use client";

import React, { useEffect, useState } from "react";
import { useI18n } from "@/app/lib/i18n";

const STORAGE_KEY = "theme-mode";

type Mode = "light" | "dark";

/**
 * Umschalter für helles/dunkles Design. Ohne gespeicherte Wahl gilt die
 * Systemeinstellung; eine manuelle Wahl wird in localStorage behalten.
 */
export default function ThemeSwitcher() {
  const { t } = useI18n();
  const [mode, setMode] = useState<Mode>("light");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMode((document.documentElement.dataset.mode as Mode) || "light");
    setMounted(true);

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onSystemChange = (event: MediaQueryListEvent) => {
      let stored: string | null = null;
      try {
        stored = localStorage.getItem(STORAGE_KEY);
      } catch {
        // ignore
      }
      if (stored === "light" || stored === "dark") return;
      const next: Mode = event.matches ? "dark" : "light";
      document.documentElement.dataset.mode = next;
      setMode(next);
    };
    media.addEventListener("change", onSystemChange);
    return () => media.removeEventListener("change", onSystemChange);
  }, []);

  const toggle = () => {
    const next: Mode = mode === "dark" ? "light" : "dark";
    document.documentElement.dataset.mode = next;
    setMode(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore
    }
  };

  const isDark = mode === "dark";
  const label = isDark ? t("nav.switchToLight") : t("nav.switchToDark");

  return (
    <button
      type="button"
      className="btn btn-secondary btn-soft btn-outline p-1"
      aria-label={label}
      title={label}
      onClick={toggle}
    >
      {mounted && isDark ? (
        <span className="icon-[tabler--sun] size-8" aria-hidden="true" />
      ) : (
        <span className="icon-[tabler--moon] size-8" aria-hidden="true" />
      )}
    </button>
  );
}
