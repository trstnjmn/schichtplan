"use client";

import React, { useEffect, useState } from "react";
import LogoutButton from "@/app/lib/LogoutButton";
import Link from "next/link";
import { auth } from "@/app/lib/firebase";
import { usePathname } from "next/navigation";
import { useData } from "@/app/lib/DataProvider";
import { useI18n } from "@/app/lib/i18n";
import OnboardingModal from "@/app/components/OnboardingModal";
import LanguageSwitcher from "@/app/components/LanguageSwitcher";

export default function Header() {
  const { settings } = useData();
  const { t } = useI18n();
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [showOnboardingModal, setShowOnboardingModal] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      setIsAdmin(!!user);
      setIsLoading(false);
    });
    return unsubscribe;
  }, []);

  const toggleDrawer = () => {
    setIsDrawerOpen(!isDrawerOpen);
  };

  const closeDrawer = () => {
    setIsDrawerOpen(false);
  };

  const getLinkClasses = (href: string) => {
    const isActive = href === pathname || (href === "/" && pathname === "/");
    return `${isActive ? "text-primary font-bold" : ""}`;
  };

  const appActive = settings?.active || false;
  const links = settings?.links || [];
  const appName = settings?.appName || "";

  const naviLinks = () => {
    if (isLoading)
      return (
        <div className="navbar-center hidden md:flex items-center">
          <span className="loading loading-spinner loading-sm"></span>
        </div>
      );

    return (
      <div className="navbar-center flex-row gap-4 items-center hidden md:flex">
        <Link
          href="/meine-schichten"
          className={getLinkClasses("/meine-schichten")}
        >
          {t("nav.myShifts")}
        </Link>
        <Link
          href="/uebersicht/zeitstrahl"
          className={getLinkClasses("/uebersicht/zeitstrahl")}
        >
          {t("nav.timeline")}
        </Link>
        {isAdmin && (
          <Link href="/schichten" className={getLinkClasses("/schichten")}>
            {t("nav.planning")}
          </Link>
        )}
        {isAdmin && (
          <Link href="/mitarbeiter" className={getLinkClasses("/mitarbeiter")}>
            {t("nav.employees")}
          </Link>
        )}
        {isAdmin && (
          <Link
            href="/uebersicht/parkausweise"
            className={getLinkClasses("/uebersicht/parkausweise")}
          >
            {t("nav.parkingPasses")}
          </Link>
        )}
        <Link
          href="/uebersicht/statistik"
          className={getLinkClasses("/uebersicht/statistik")}
        >
          {t("nav.statistics")}
        </Link>
        {isAdmin && (
          <Link href="/settings" className={getLinkClasses("/settings")}>
            {t("nav.settings")}
          </Link>
        )}
        {(appActive || isAdmin) && links.length > 0 && (
          <div tabIndex={0} className="flex flex-wrap gap-4 items-center">
            {links.map((l, i) => (
              <a
                key={i}
                href={l.link}
                target="_blank"
                rel="noopener noreferrer"
              >
                {l.title}
              </a>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      <nav className="navbar rounded-box shadow-base-300/20 shadow-sm items-center relative z-30">
        <div className="navbar-start items-center">
          <Link
            className="link text-base-content hover:text-primary text-xl font-bold no-underline"
            href="/meine-schichten"
          >
            {appName}
          </Link>
        </div>
        {naviLinks()}

        <div className="navbar-end items-center gap-4">
          <LanguageSwitcher />
          <button
            type="button"
            className="btn btn-secondary btn-circle btn-soft btn-outline"
            title={t("nav.help")}
            onClick={() => setShowOnboardingModal(true)}
          >
            <span className="icon-[tabler--help] size-8"></span>
          </button>
          <div className="hidden md:inline-flex items-center">
            {!isAdmin && (
              <button
                type="button"
                className="btn btn-secondary btn-circle btn-soft btn-outline"
                onClick={() => {
                  localStorage.removeItem("isAuthenticated");
                  window.location.href = "/?admin=1";
                }}
              >
                <span className="icon-[tabler--login] size-8"></span>
              </button>
            )}
            {isAdmin && (
              <div>
                <LogoutButton />
              </div>
            )}
          </div>

          <div className="inline-flex md:hidden items-center">
            <button
              type="button"
              className="btn btn-secondary btn-soft btn-circle btn-outline"
              aria-label={t("nav.openNav")}
              aria-expanded={isDrawerOpen}
              onClick={toggleDrawer}
            >
              <span className="icon-[tabler--menu-2] size-8"></span>
            </button>
          </div>
        </div>
      </nav>

      <div
        id="overlay-end-example"
        className={`fixed top-0 right-0 bottom-0 z-50 w-80 bg-base-100 shadow-lg transform transition-transform duration-300 ease-in-out ${
          isDrawerOpen ? "translate-x-0" : "translate-x-full"
        }`}
        role="dialog"
        aria-modal="true"
      >
        <div className="drawer-header flex items-center justify-between p-4">
          <button
            type="button"
            className="btn btn-text btn-circle absolute end-3 top-3"
            aria-label={t("nav.closeNav")}
            onClick={closeDrawer}
          >
            X
          </button>
        </div>
        <div className="p-4 flex flex-col gap-2">
          <Link
            href="/meine-schichten"
            className={getLinkClasses("/meine-schichten")}
            onClick={closeDrawer}
          >
            {t("nav.myShifts")}
          </Link>
          <Link
            href="/uebersicht/zeitstrahl"
            className={getLinkClasses("/uebersicht/zeitstrahl")}
            onClick={closeDrawer}
          >
            {t("nav.timeline")}
          </Link>
          {isAdmin && (
            <Link
              href="/schichten"
              className={getLinkClasses("/schichten")}
              onClick={closeDrawer}
            >
              {t("nav.planning")}
            </Link>
          )}
          {isAdmin && (
            <Link
              href="/uebersicht/parkausweise"
              className={getLinkClasses("/uebersicht/parkausweise")}
              onClick={closeDrawer}
            >
              {t("nav.parkingPasses")}
            </Link>
          )}
          <Link
            href="/uebersicht/statistik"
            className={getLinkClasses("/uebersicht/statistik")}
            onClick={closeDrawer}
          >
            {t("nav.statistics")}
          </Link>
          {(appActive || isAdmin) && links.length > 0 && (
            <div tabIndex={0} className="flex flex-col gap-2">
              {links.map((l, i) => (
                <a
                  key={i}
                  href={l.link}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {l.title}
                </a>
              ))}
            </div>
          )}
          <div className="flex flex-col gap-2 mt-8">
            {isAdmin && (
              <Link
                href="/mitarbeiter"
                className={getLinkClasses("/mitarbeiter")}
                onClick={closeDrawer}
              >
                {t("nav.employees")}
              </Link>
            )}
            {isAdmin && (
              <Link
                href="/settings"
                className={getLinkClasses("/settings")}
                onClick={closeDrawer}
              >
                {t("nav.settings")}
              </Link>
            )}
          </div>
        </div>
        <div className="drawer-footer absolute end-3 bottom-5">
          {!isAdmin && (
            <button
              type="button"
              className="btn btn-secondary btn-circle btn-soft btn-outline"
              onClick={() => {
                localStorage.removeItem("isAuthenticated");
                closeDrawer();
                window.location.href = "/?admin=1";
              }}
            >
              <span className="icon-[tabler--login] size-8"></span>
            </button>
          )}
          {isAdmin && <LogoutButton />}
        </div>
      </div>
      {isDrawerOpen && (
        <div
          className="fixed inset-0 bg-base-300/60 flex items-center justify-center z-40 p-4"
          onClick={closeDrawer}
        ></div>
      )}
      <OnboardingModal
        isOpen={showOnboardingModal}
        onClose={() => setShowOnboardingModal(false)}
      />
    </>
  );
}
