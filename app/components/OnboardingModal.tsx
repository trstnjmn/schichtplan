"use client";

import React, { useRef } from "react";
import { ChairIcon, FunkIcon } from "@/app/components/Icons";
import { useI18n } from "@/app/lib/i18n";
import { useDialogA11y } from "@/app/lib/useDialogA11y";

const STORAGE_KEY = "onboardingDismissed";

interface OnboardingModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function OnboardingModal({
  isOpen,
  onClose,
}: OnboardingModalProps) {
  const { t } = useI18n();
  const dialogRef = useRef<HTMLDivElement>(null);

  const handleDismiss = () => {
    localStorage.setItem(STORAGE_KEY, "true");
    onClose();
  };

  useDialogA11y(isOpen, dialogRef, handleDismiss);

  if (!isOpen) return null;

  const defaultHints = [
    t("onboarding.myShiftsHint1"),
    <>
      {t("onboarding.myShiftsHint2")}
      <span>{t("onboarding.myShiftsHint2Highlight")}</span>
      {t("onboarding.myShiftsHint2Suffix")}
    </>,
    <>
      {t("onboarding.myShiftsHint3")}
      <span>{t("onboarding.myShiftsHint3Highlight")}</span>
      {t("onboarding.myShiftsHint3Suffix")}
    </>,
    t("onboarding.myShiftsHint4"),
    <>
      {t("onboarding.myShiftsHint5Prefix")} <FunkIcon />{" "}
      {t("onboarding.myShiftsHint5Middle")}
    </>,
    <>
      {t("onboarding.myShiftsHint6Prefix")} <ChairIcon />{" "}
      {t("onboarding.myShiftsHint6Middle")}
    </>,
    t("onboarding.myShiftsHint7"),
    t("onboarding.myShiftsHint8"),
    t("onboarding.zeitstrahlHint1"),
    t("onboarding.zeitstrahlHint2"),
  ];

  return (
    <div
      className="fixed inset-0 bg-base-300/60 flex items-center justify-center z-50"
      aria-hidden="true"
      onClick={handleDismiss}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="onboarding-title"
        tabIndex={-1}
        className="bg-base-100 rounded-lg shadow-xl p-6 w-[90%] md:w-[60%] max-h-[80vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-col gap-1">
          <h2 id="onboarding-title" className="font-bold text-2xl">
            {t("onboarding.title")}
          </h2>
          <ul className="list-disc list-inside text-xl space-y-1">
            {defaultHints.map((hint, i) => (
              <li key={i}>{hint}</li>
            ))}
          </ul>
        </div>
        <div className="flex justify-end">
          <button className="btn btn-ghost mt-4" onClick={handleDismiss}>
            {t("common.close")}
          </button>
        </div>
      </div>
    </div>
  );
}
