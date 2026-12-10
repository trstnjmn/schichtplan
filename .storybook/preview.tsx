import React, { useEffect } from "react";
import type { Preview } from "@storybook/nextjs-vite";
import "@/app/globals.css";
import { I18nProvider, useI18n, type Locale } from "@/app/lib/i18n";
import { TenantProvider } from "@/app/lib/TenantProvider";
import { DataProvider } from "@/app/lib/DataProvider";
import { mockTenantConfig } from "./mocks/tenant";
import type { UserRole } from "@/app/lib/types";

const THEMES = ["light", "dark"] as const;
const LOCALES: Locale[] = ["de", "en", "ru"];
const ROLES: UserRole[] = ["admin", "hauptordner", "member", "sysadmin"];

/** Setzt die Sprache im echten I18n-Context, sobald das Toolbar-Global wechselt. */
function LocaleBridge({ locale }: { locale: Locale }) {
  const { setLocale } = useI18n();

  useEffect(() => {
    setLocale(locale);
    document.documentElement.lang = locale;
  }, [locale, setLocale]);

  return null;
}

function StoryFrame({
  theme,
  locale,
  role,
  children,
}: {
  theme: string;
  locale: Locale;
  role: UserRole;
  children: React.ReactNode;
}) {
  useEffect(() => {
    document.documentElement.dataset.theme = "jworg";
    document.documentElement.dataset.mode = theme;
  }, [theme]);

  // Der gemockte useTenant liest diesen Wert beim Rendern.
  mockTenantConfig.role = role;

  return (
    <TenantProvider>
      <DataProvider>
        <I18nProvider key={locale}>
          <LocaleBridge locale={locale} />
          <div className="min-h-screen bg-base-200 p-4 text-base-content">
            {children}
          </div>
        </I18nProvider>
      </DataProvider>
    </TenantProvider>
  );
}

const preview: Preview = {
  globalTypes: {
    theme: {
      description: "Helles oder dunkles Design",
      defaultValue: "light",
      toolbar: {
        title: "Theme",
        icon: "sun",
        items: THEMES.map((value) => ({
          value,
          title: value === "light" ? "Light" : "Dark",
        })),
        dynamicValue: false,
      },
    },
    locale: {
      description: "Sprache der Oberfläche",
      defaultValue: "de",
      toolbar: {
        title: "Sprache",
        icon: "globe",
        items: LOCALES.map((value) => ({
          value,
          title:
            value === "de" ? "Deutsch" : value === "en" ? "English" : "Русский",
        })),
        dynamicValue: false,
      },
    },
    role: {
      description: "Rolle für Zugangs-Gates",
      defaultValue: "admin",
      toolbar: {
        title: "Rolle",
        icon: "user",
        items: ROLES.map((value) => ({ value, title: value })),
        dynamicValue: false,
      },
    },
  },
  decorators: [
    (Story, context) => {
      const theme = String(context.globals.theme ?? "light");
      const locale = (context.globals.locale ?? "de") as Locale;
      const role = (context.globals.role ?? "admin") as UserRole;

      return (
        <StoryFrame theme={theme} locale={locale} role={role}>
          <Story />
        </StoryFrame>
      );
    },
  ],
  parameters: {
    layout: "padded",
    backgrounds: { disable: true },
    controls: { expanded: true },
    // Die App nutzt durchgehend den App Router; next/navigation-Hooks
    // (z. B. useRouter in den Gates) benötigen diesen Parameter.
    nextjs: { appDirectory: true },
  },
};

export default preview;
