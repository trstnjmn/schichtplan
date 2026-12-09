"use client";

import React, { useMemo, useState } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { useTenant } from "@/app/lib/TenantProvider";
import { useI18n } from "@/app/lib/i18n";

export type GuideKey = "benutzer" | "hauptordner" | "admin" | "sysadmin";

const ALL_GUIDES: GuideKey[] = ["benutzer", "hauptordner", "admin", "sysadmin"];

// Verweise zwischen den Markdown-Dateien sollen innerhalb der Tabs bleiben.
const FILE_TO_GUIDE: Record<string, GuideKey> = {
  "ANLEITUNG_BENUTZER.md": "benutzer",
  "ANLEITUNG_HAUPTORDNER.md": "hauptordner",
  "ANLEITUNG_ADMIN.md": "admin",
  "ANLEITUNG_SYSADMIN.md": "sysadmin",
};

interface AnleitungTabsProps {
  contents: Record<GuideKey, string>;
}

export default function AnleitungTabs({ contents }: AnleitungTabsProps) {
  const { role, isSysAdminAccount } = useTenant();
  const { t } = useI18n();
  const [active, setActive] = useState<GuideKey>("benutzer");

  // Höhere Rollen erben die Anleitungen der niedrigeren Rollen.
  const visibleGuides = useMemo(
    () =>
      ALL_GUIDES.filter((key) => {
        switch (key) {
          case "hauptordner":
            return role === "hauptordner";
          case "admin":
            return role === "admin" || isSysAdminAccount;
          case "sysadmin":
            return isSysAdminAccount;
          default:
            return true;
        }
      }),
    [role, isSysAdminAccount],
  );

  // Rolle kann sich nach dem Laden ändern (z. B. Dev-User-Switcher).
  const current = visibleGuides.includes(active) ? active : visibleGuides[0];

  const components: Components = {
    a: ({ href, children }) => {
      const target = href ?? "";
      // Markdown-Dateien niemals direkt verlinken: stattdessen innerhalb der
      // Tabs wechseln oder - wenn die Anleitung für die Rolle nicht verfügbar
      // ist - den Text ohne Link anzeigen.
      if (/\.md(?:[?#]|$)/i.test(target)) {
        const file = target.split("#")[0].replace(/^\.\//, "");
        const guide = FILE_TO_GUIDE[file];
        if (guide && visibleGuides.includes(guide)) {
          return (
            <button
              type="button"
              className="link link-primary"
              onClick={() => setActive(guide)}
            >
              {children}
            </button>
          );
        }
        return <span>{children}</span>;
      }
      if (/^https?:\/\//.test(target)) {
        return (
          <a href={target} target="_blank" rel="noopener noreferrer">
            {children}
          </a>
        );
      }
      return <a href={href}>{children}</a>;
    },
    table: ({ children }) => (
      <div className="overflow-x-auto">
        <table>{children}</table>
      </div>
    ),
  };

  return (
    <div className="p-4 bg-base-200 min-h-screen">
      <div className="mx-auto max-w-5xl space-y-4">
        <div>
          <h1 className="text-2xl font-bold">{t("anleitung.title")}</h1>
          <p className="text-sm text-base-content/70">{t("anleitung.hint")}</p>
        </div>
        <div className="card bg-base-100 shadow-sm">
          <div
            role="tablist"
            aria-label={t("anleitung.title")}
            className="tabs tabs-bordered flex-wrap"
          >
            {visibleGuides.map((key) => (
              <button
                key={key}
                type="button"
                role="tab"
                id={`anleitung-tab-${key}`}
                aria-selected={current === key}
                aria-controls={`anleitung-panel-${key}`}
                className={`tab ${current === key ? "tab-active" : ""}`}
                onClick={() => setActive(key)}
              >
                {t(`anleitung.tab.${key}`)}
              </button>
            ))}
          </div>
          <div className="card-body">
            {visibleGuides.map((key) => (
              <div
                key={key}
                role="tabpanel"
                id={`anleitung-panel-${key}`}
                aria-labelledby={`anleitung-tab-${key}`}
                hidden={current !== key}
                className="anleitung-content"
              >
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={components}
                >
                  {contents[key]}
                </ReactMarkdown>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
