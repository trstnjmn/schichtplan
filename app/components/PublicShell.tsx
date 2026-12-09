"use client";

import React from "react";
import Link from "next/link";
import { useI18n } from "@/app/lib/i18n";
import LanguageSwitcher from "@/app/components/LanguageSwitcher";
import ThemeSwitcher from "@/app/components/ThemeSwitcher";

export const GITHUB_URL = "https://github.com/trstnjmn";

export default function PublicShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const { t } = useI18n();

  return (
    <div className="min-h-screen flex flex-col bg-base-200">
      <header className="navbar bg-base-100 shadow-sm sticky top-0 z-30">
        <div className="navbar-start">
          <Link
            href="/landingPage"
            className="text-xl font-bold no-underline text-base-content hover:text-primary"
          >
            {t("landing.brand")}
          </Link>
        </div>
        <div className="navbar-end gap-2">
          <Link
            href="/meine-schichten?login=1"
            className="btn btn-primary btn-sm"
          >
            {t("landing.login")}
          </Link>
          <ThemeSwitcher />
          <LanguageSwitcher />
        </div>
      </header>

      <div className="flex-1">{children}</div>

      <footer className="bg-base-100 border-t border-base-300 p-6 flex flex-col items-center gap-2">
        <nav
          className="flex flex-wrap justify-center gap-6"
          aria-label={t("landing.brand")}
        >
          <Link href="/landingPage" className="link link-hover">
            {t("landing.brand")}
          </Link>
          <Link href="/datenschutz" className="link link-hover">
            {t("nav.privacy")}
          </Link>
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="link link-hover"
          >
            {t("landing.github")}
          </a>
        </nav>
        <p className="text-sm text-base-content/70">
          {t("landing.footerNote")}
        </p>
      </footer>
    </div>
  );
}
