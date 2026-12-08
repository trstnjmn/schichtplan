"use client";

import React, { useEffect, useRef, useState } from "react";
import LogoutButton from "@/app/lib/LogoutButton";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTenant } from "@/app/lib/TenantProvider";
import { useData } from "@/app/lib/DataProvider";
import { useI18n } from "@/app/lib/i18n";
import OnboardingModal from "@/app/components/OnboardingModal";
import LanguageSwitcher from "@/app/components/LanguageSwitcher";

export default function Header() {
  const { settings } = useData();
  const { tenantId, isAdmin, isHauptordner, isSysAdminAccount, ready } =
    useTenant();
  const { t } = useI18n();
  const [isLoading, setIsLoading] = useState(true);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [showOnboardingModal, setShowOnboardingModal] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    if (ready) setIsLoading(false);
  }, [ready]);

  useEffect(() => {
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        setScrolled(window.scrollY > 10);
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    const el = navRef.current;
    if (!el) return;
    const update = () => {
      document.documentElement.style.setProperty(
        "--header-h",
        `${el.getBoundingClientRect().height}px`,
      );
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const toggleDrawer = () => {
    setIsDrawerOpen(!isDrawerOpen);
  };

  const closeDrawer = () => {
    setIsDrawerOpen(false);
  };

  const getLinkClasses = (href: string) => {
    const isActive = href === pathname || (href === "/" && pathname === "/");
    return `btn btn-text btn-outline btn-primary ${isActive ? "text-primary font-bold" : ""}`;
  };

  const appActive = settings?.active || false;
  const links = settings?.links || [];
  const appName = settings?.appName || "";
  // Sysadmins ohne geöffnete Instanz sehen nur die Systemverwaltung.
  const showTenantNav = !isSysAdminAccount || Boolean(tenantId);

  const naviLinks = () => {
    if (isLoading)
      return (
        <div className="navbar-center hidden md:flex items-center">
          <span className="loading loading-spinner loading-sm"></span>
        </div>
      );

    if (!showTenantNav) return null;

    return (
      <div className="navbar-center flex-row gap-1 items-center hidden lg:flex">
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
        {(isAdmin || isHauptordner) && (
          <Link href="/schichten" className={getLinkClasses("/schichten")}>
            {t("nav.planning")}
          </Link>
        )}
        <Link
          href="/uebersicht/statistik"
          className={getLinkClasses("/uebersicht/statistik")}
        >
          {t("nav.statistics")}
        </Link>
        {(appActive || isAdmin) && links.length > 0 && (
          <div
            tabIndex={0}
            className="flex-wrap gap-1 items-center hidden lg:flex"
          >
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
      <nav
        ref={navRef}
        className={`navbar items-center sticky top-0 z-30 transition-all duration-200 ${
          scrolled
            ? "bg-base-100/80 backdrop-blur-md shadow-sm"
            : "bg-base-100 shadow-base-300/20 shadow-sm"
        }`}
      >
        <div className="navbar-start items-center gap-4">
          <Link
            className="link text-base-content hover:text-primary text-xl font-bold no-underline"
            href={isSysAdminAccount ? "/sysadmin" : "/meine-schichten"}
          >
            {appName || (isSysAdminAccount ? t("sysadmin.title") : "")}
          </Link>
          {isSysAdminAccount && tenantId && (
            <span
              className="text-secondary text-lg hidden md:inline-flex"
              title={t("sysadmin.tenant")}
            >
              ID: {tenantId}
            </span>
          )}
        </div>
        {naviLinks()}

        <div className="navbar-end items-center">
          <button
            type="button"
            className="btn btn-secondary btn-soft btn-outline p-1 mr-2"
            title={t("nav.help")}
            onClick={() => setShowOnboardingModal(true)}
          >
            <span className="icon-[tabler--help] size-8"></span>
          </button>
          <LanguageSwitcher />
          {isSysAdminAccount && (
            <Link
              href="/sysadmin"
              className={`btn btn-secondary btn-soft btn-outline p-1 hidden md:inline-flex ${
                pathname === "/sysadmin" ? "text-primary font-bold" : ""
              }`}
              title={t("nav.sysadmin")}
            >
              <span className="icon-[tabler--settings-cog] size-8"></span>
            </Link>
          )}
          <div className="inline-flex  items-center">
            <button
              type="button"
              className="btn btn-secondary btn-soft btn-outline p-1"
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
            className="btn btn-text absolute end-3 top-3"
            aria-label={t("nav.closeNav")}
            onClick={closeDrawer}
          >
            X
          </button>
        </div>
        <div className="p-4 flex flex-col gap-2">
          {showTenantNav && (
            <>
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
              {(isAdmin || isHauptordner) && (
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
            </>
          )}
          {showTenantNav && (appActive || isAdmin) && links.length > 0 && (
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
          {showTenantNav && (isAdmin || isHauptordner) && (
            <Link
              href="/abteilung"
              className={getLinkClasses("/abteilung")}
              onClick={closeDrawer}
            >
              {t("nav.abteilung")}
            </Link>
          )}
          {showTenantNav && (isAdmin || isHauptordner) && (
            <Link
              href="/mitarbeiter"
              className={getLinkClasses("/mitarbeiter")}
              onClick={closeDrawer}
            >
              {t("nav.employees")}
            </Link>
          )}
          {showTenantNav && isAdmin && (
            <Link
              href="/settings"
              className={getLinkClasses("/settings")}
              onClick={closeDrawer}
            >
              {t("nav.settings")}
            </Link>
          )}
          {isSysAdminAccount && (
            <>
              <Link
                href="/sysadmin"
                className={getLinkClasses("/sysadmin")}
                onClick={closeDrawer}
              >
                {t("nav.sysadmin")}
              </Link>
              <Link
                href="/sysadmin/users"
                className={getLinkClasses("/sysadmin/users")}
                onClick={closeDrawer}
              >
                {t("sysadmin.manageUsers")}
              </Link>
            </>
          )}
        </div>
        <div className="drawer-footer absolute end-3 bottom-5">
          <LogoutButton onLogout={closeDrawer} />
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
