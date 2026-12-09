"use client";

import React, { useMemo, useState } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { useTenant } from "@/app/lib/TenantProvider";
import { useI18n } from "@/app/lib/i18n";

export type GuideKey = "benutzer" | "hauptordner" | "admin" | "sysadmin";

const ALL_GUIDES: GuideKey[] = ["benutzer", "hauptordner", "admin", "sysadmin"];

// Staffelung: höhere Rollen sehen auch alle Anleitungen der niedrigeren Rollen.
const GUIDE_RANK: Record<GuideKey, number> = {
  benutzer: 0,
  hauptordner: 1,
  admin: 2,
  sysadmin: 3,
};
const ROLE_RANK: Record<string, number> = {
  hauptordner: 1,
  admin: 2,
  sysadmin: 3,
};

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

  const visibleGuides = useMemo(() => {
    // Sysadmin mit geöffnetem Tenant hat effektiv die Rolle 'admin', darf aber
    // trotzdem alle Anleitungen sehen.
    const rank = isSysAdminAccount ? 3 : (ROLE_RANK[role ?? ""] ?? 0);
    return ALL_GUIDES.filter((key) => GUIDE_RANK[key] <= rank);
  }, [role, isSysAdminAccount]);

  // Rolle kann sich nach dem Laden ändern (z. B. Dev-User-Switcher).
  const current = visibleGuides.includes(active) ? active : visibleGuides[0];

  // Einzelne Stelle, über die ein Tab aktiviert wird: verhindert, dass ein
  // Querverweis einen Tab öffnet, für den die aktuelle Rolle kein Recht hat.
  const selectGuide = (key: GuideKey) => {
    if (visibleGuides.includes(key)) setActive(key);
  };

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
              onClick={() => selectGuide(guide)}
            >
              {children}
            </button>
          );
        }
        // Kein Link auf die Datei und kein Wechsel in einen gesperrten Tab.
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
        <h1 className="text-2xl font-bold">{t("anleitung.title")}</h1>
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
                onClick={() => selectGuide(key)}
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
