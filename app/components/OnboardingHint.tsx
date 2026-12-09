"use client";

import React, { useState, useEffect } from "react";
import { useI18n } from "@/app/lib/i18n";

interface OnboardingHintProps {
  isAdmin: boolean;
  pageKey: string;
  title: string;
  hints: React.ReactNode[];
}

export default function OnboardingHint({
  isAdmin,
  pageKey,
  title,
  hints,
}: OnboardingHintProps) {
  const { t } = useI18n();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (isAdmin) return;
    const dismissed = localStorage.getItem(`onboardingDismissed:${pageKey}`);
    if (!dismissed) {
      setVisible(true);
    }
  }, [isAdmin, pageKey]);

  const handleDismiss = () => {
    localStorage.setItem(`onboardingDismissed:${pageKey}`, "true");
    setVisible(false);
  };

  if (!visible || isAdmin) return null;

  return (
    <div className="card bg-base-100 shadow-lg mb-4">
      <div className="card-body p-4">
        <div className="flex items-center justify-between">
          <h3 className="card-title text-lg">{title}</h3>
          <button
            type="button"
            className="btn btn-ghost btn-xs"
            aria-label={t("common.dismiss")}
            onClick={handleDismiss}
          >
            <span className="icon-[tabler--x] size-4"></span>
          </button>
        </div>
        <ul className="list-disc list-inside text-sm space-y-0.5 text-base-content/80">
          {hints.map((hint, i) => (
            <li key={i}>{hint}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
