"use client";

import React from "react";
import { useI18n } from "@/app/lib/i18n";
import PublicShell, { GITHUB_URL } from "@/app/components/PublicShell";

const SECTIONS = [
  "responsible",
  "data",
  "purpose",
  "hosting",
  "cookies",
  "rights",
  "contact",
] as const;

export default function DatenschutzPage() {
  const { t } = useI18n();

  return (
    <PublicShell>
      <div className="mx-auto max-w-3xl px-4 py-12 space-y-4">
        <h1 className="text-3xl font-bold">{t("privacy.title")}</h1>
        <p className="text-base-content/70">{t("privacy.intro")}</p>
        {SECTIONS.map((key) => (
          <section key={key} className="card bg-base-100 p-5">
            <h2 className="font-bold text-lg mb-2">
              {t(`privacy.${key}.title`)}
            </h2>
            <p className="text-sm text-base-content/80">
              {t(`privacy.${key}.text`)}
            </p>
          </section>
        ))}
        <a
          href={GITHUB_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="link link-primary inline-block"
        >
          {t("landing.github")}
        </a>
      </div>
    </PublicShell>
  );
}
