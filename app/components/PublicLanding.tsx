"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTenant } from "@/app/lib/TenantProvider";
import { useI18n } from "@/app/lib/i18n";
import PublicShell, { GITHUB_URL } from "@/app/components/PublicShell";

const FEATURES = [
  "employees",
  "positions",
  "assignment",
  "overview",
  "languages",
  "tenants",
] as const;

export default function PublicLanding() {
  const router = useRouter();
  const { ready, uid, tenantId } = useTenant();
  const { t } = useI18n();

  // Wer bereits Zugang hat (Firebase-Konto oder Zugangscode in der URL),
  // soll direkt in der App landen – auch der Sysadmin-Link /?tenant=....
  useEffect(() => {
    if (!ready) return;
    const hasTenantParam = Boolean(
      new URLSearchParams(window.location.search).get("tenant"),
    );
    if (hasTenantParam || uid || tenantId) router.replace("/meine-schichten");
  }, [ready, uid, tenantId, router]);

  return (
    <PublicShell>
      <section className="bg-base-100">
        <div className="mx-auto max-w-5xl px-4 py-16 space-y-6 text-center">
          <h1 className="text-4xl md:text-5xl font-bold">
            {t("landing.heroTitle")}
          </h1>
          <p className="text-lg text-base-content/70 max-w-3xl mx-auto">
            {t("landing.heroText")}
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary"
            >
              {t("landing.contactButton")}
            </a>
            <Link
              href="/meine-schichten"
              className="btn btn-outline btn-primary"
            >
              {t("landing.login")}
            </Link>
          </div>
          <p className="text-sm text-base-content/60">
            {t("landing.heroHint")}
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-12">
        <h2 className="text-2xl font-bold mb-6">
          {t("landing.featuresTitle")}
        </h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((key) => (
            <article key={key} className="card bg-base-100 shadow-sm">
              <div className="card-body">
                <h3 className="card-title text-lg">
                  {t(`landing.features.${key}.title`)}
                </h3>
                <p className="text-sm text-base-content/70">
                  {t(`landing.features.${key}.text`)}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-12 space-y-6">
        <h2 className="text-2xl font-bold">{t("landing.stepsTitle")}</h2>
        <ol className="space-y-3">
          {[1, 2, 3].map((step) => (
            <li
              key={step}
              className="card bg-base-100 p-4 flex items-start gap-4"
            >
              <span className="badge badge-primary badge-lg">{step}</span>
              <span>{t(`landing.step${step}`)}</span>
            </li>
          ))}
        </ol>
        <div className="card bg-base-100 shadow-sm p-6 space-y-3">
          <h3 className="font-bold text-lg">{t("landing.requestTitle")}</h3>
          <p className="text-sm text-base-content/70">
            {t("landing.requestText")}
          </p>
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary w-fit"
          >
            {t("landing.contactButton")}
          </a>
        </div>
      </section>
    </PublicShell>
  );
}
