"use client";

import React from "react";
import LogoutButton from "@/app/lib/LogoutButton";
import Link from "next/link";
import { useEffect, useState } from "react";
import { auth } from "@/app/lib/firebase";
import { usePathname } from "next/navigation";
import { useData } from "@/app/lib/DataProvider";
import OnboardingModal from "@/app/components/OnboardingModal";

export default function Header() {
  const { settings } = useData();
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
        <div className="navbar-center hidden md:flex">
          <span className="loading loading-spinner loading-sm"></span>
        </div>
      );

    return (
      <div className="navbar-center flex-row gap-4 hidden md:flex">
        <Link
          href="/meine-schichten"
          className={getLinkClasses("/meine-schichten")}
        >
          Meine Schichten
        </Link>
        <Link
          href="/uebersicht/zeitstrahl"
          className={getLinkClasses("/uebersicht/zeitstrahl")}
        >
          Schichtverlauf
        </Link>
        {isAdmin && (
          <Link href="/schichten" className={getLinkClasses("/schichten")}>
            Schichtplanung
          </Link>
        )}
        {isAdmin && (
          <Link href="/mitarbeiter" className={getLinkClasses("/mitarbeiter")}>
            Mitarbeiter
          </Link>
        )}
        <Link
          href="/uebersicht/schichten"
          className={getLinkClasses("/uebersicht/schichten")}
        >
          Schichten
        </Link>
        {isAdmin && (
          <Link
            href="/uebersicht/parkausweise"
            className={getLinkClasses("/uebersicht/parkausweise")}
          >
            Parkausweise
          </Link>
        )}
        <Link
          href="/uebersicht/statistik"
          className={getLinkClasses("/uebersicht/statistik")}
        >
          Statistik
        </Link>
        {isAdmin && (
          <Link href="/settings" className={getLinkClasses("/settings")}>
            Einstellungen
          </Link>
        )}
        {(appActive || isAdmin) && links.length > 0 && (
          <div tabIndex={0} className="flex flex-wrap gap-4">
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
      <nav className="navbar rounded-box shadow-base-300/20 shadow-sm">
        <div className="navbar-start">
          <Link
            className="link text-base-content hover:text-primary text-xl font-bold no-underline"
            href="/meine-schichten"
          >
            {appName}
          </Link>
        </div>
        {naviLinks()}

        <div className="navbar-end items-center gap-4">
          <button
            type="button"
            className="btn btn-sm btn-ghost btn-circle"
            title="Hilfe"
            onClick={() => setShowOnboardingModal(true)}
          >
            <span className="icon-[tabler--help] size-5"></span>
          </button>
          <div className="hidden md:inline-block">
            {!isAdmin && (
              <button
                className="text-base-content hover:text-primary cursor-pointer bg-transparent border-none"
                onClick={() => {
                  localStorage.removeItem("isAuthenticated");
                  window.location.href = "/?admin=1";
                }}
              >
                Admin Login
              </button>
            )}
            {isAdmin && (
              <div>
                <LogoutButton />
              </div>
            )}
          </div>

          <div className="dropdown relative inline-flex md:hidden">
            <button
              type="button"
              className="btn btn-primary"
              aria-label="Navigation öffnen"
              aria-expanded={isDrawerOpen}
              onClick={toggleDrawer}
            >
              Navigation öffnen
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
          <h3 className="drawer-title text-lg font-semibold">Navigation</h3>
          <button
            type="button"
            className="btn btn-text btn-circle btn-sm absolute end-3 top-3"
            aria-label="Navigation schließen"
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
            Meine Schichten
          </Link>
          <Link
            href="/uebersicht/zeitstrahl"
            className={getLinkClasses("/uebersicht/zeitstrahl")}
            onClick={closeDrawer}
          >
            Schichtverlauf
          </Link>
          {isAdmin && (
            <Link
              href="/schichten"
              className={getLinkClasses("/schichten")}
              onClick={closeDrawer}
            >
              Schichtplanung
            </Link>
          )}
          <Link
            href="/uebersicht/schichten"
            className={getLinkClasses("/uebersicht/schichten")}
            onClick={closeDrawer}
          >
            Schichten
          </Link>
          {isAdmin && (
            <Link
              href="/uebersicht/parkausweise"
              className={getLinkClasses("/uebersicht/parkausweise")}
              onClick={closeDrawer}
            >
              Parkausweise
            </Link>
          )}
          <Link
            href="/uebersicht/statistik"
            className={getLinkClasses("/uebersicht/statistik")}
            onClick={closeDrawer}
          >
            Statistik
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
                Mitarbeiter
              </Link>
            )}
            {isAdmin && (
              <Link
                href="/settings"
                className={getLinkClasses("/settings")}
                onClick={closeDrawer}
              >
                Einstellungen
              </Link>
            )}
          </div>
        </div>
        <div className="drawer-footer p-4">
          <button
            type="button"
            className="btn btn-sm btn-ghost btn-circle"
            title="Hilfe"
            onClick={() => {
              closeDrawer();
              setShowOnboardingModal(true);
            }}
          >
            <span className="icon-[tabler--help] size-5"></span>
            <span className="ml-1">Hilfe</span>
          </button>
          {!isAdmin && (
            <button
              className="text-base-content hover:text-primary cursor-pointer bg-transparent border-none"
              onClick={() => {
                localStorage.removeItem("isAuthenticated");
                closeDrawer();
                window.location.href = "/?admin=1";
              }}
            >
              Admin Login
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
