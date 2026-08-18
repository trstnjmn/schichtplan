"use client";

import React from "react";
import { ChairIcon, FunkIcon } from "@/app/components/Icons";
import { useI18n } from "@/app/lib/i18n";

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

  if (!isOpen) return null;

  const defaultHints = [
    t("onboarding.hint1"),
    t("onboarding.hint2"),
    t("onboarding.hint3"),
    t("onboarding.hint4"),
    <>
      <span
        className="bg-green-200 rounded-lg text-black items-center p-2 py-0 px-1"
        role="alert"
      >
        {t("onboarding.hint5")}
      </span>
    </>,
    <>
      <span
        className="bg-blue-200 rounded-lg text-black items-center p-2 py-0 px-1"
        role="alert"
      >
        {t("onboarding.hint6")}
      </span>
    </>,
    t("onboarding.hint7"),
    <>
      {t("onboarding.hint8Prefix")} <FunkIcon /> {t("onboarding.hint8Suffix")}
    </>,
    <>
      {t("onboarding.hint9Prefix")} <ChairIcon /> {t("onboarding.hint9Suffix")}
    </>,
    t("onboarding.hint10"),
    t("onboarding.hint10Suffix"),
    t("onboarding.hint11"),
    t("onboarding.hint12Prefix"),
    <>
      {t("onboarding.hint13Prefix")}
      <span className="bg-green-200 rounded-lg text-black items-center p-2 py-0 px-1 ml-1">
        {t("onboarding.hint13Highlight")}
      </span>{" "}
      {t("onboarding.hint13Suffix")}
    </>,
  ];

  const handleDismiss = () => {
    localStorage.setItem(STORAGE_KEY, "true");
    onClose();
  };

  return (
    <div
      className="fixed inset-0 bg-base-300/60 flex items-center justify-center z-50"
      onClick={handleDismiss}
    >
      <div
        className="bg-base-100 rounded-lg shadow-xl p-6 w-[90%] md:w-[60%] max-h-[80vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-col gap-1">
          <h2 className="font-bold text-2xl">{t("onboarding.title")}</h2>
          <ul className="list-disc list-inside text-xl space-y-1">
            {defaultHints.map((hint, i) => (
              <li key={i}>{hint}</li>
            ))}
          </ul>
        </div>
        <div className="flex justify-end">
          <button className="btn btn-sm btn-ghost mt-4" onClick={handleDismiss}>
            {t("common.close")}
          </button>
        </div>
      </div>
    </div>
  );
}
