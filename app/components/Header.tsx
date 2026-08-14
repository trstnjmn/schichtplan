"use client";

import React from "react";
import LogoutButton from "@/app/lib/LogoutButton";
import Link from "next/link";
import { useEffect, useState, useRef } from "react";
import { auth } from "@/app/lib/firebase";
import { usePathname } from "next/navigation";
import { useData } from "@/app/lib/DataProvider";

export default function Header() {
  const { settings } = useData();
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isUebersichtOpen, setIsUebersichtOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      setIsAdmin(!!user);
      setIsLoading(false);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsUebersichtOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const toggleDrawer = () => {
    setIsDrawerOpen(!isDrawerOpen);
  };

  const closeDrawer = () => {
    setIsDrawerOpen(false);
  };

  const isUebersichtActive =
    pathname === "/uebersicht" || pathname.startsWith("/uebersicht/");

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
        <Link href="/einsatzplan" className={getLinkClasses("/einsatzplan")}>
          Einsatzplan
        </Link>
        <div className="dropdown" ref={dropdownRef}>
          <button
            tabIndex={0}
            className={`${isUebersichtActive ? "text-primary font-bold" : ""} cursor-pointer`}
            onClick={() => setIsUebersichtOpen(!isUebersichtOpen)}
          >
            Übersicht
          </button>
          {isUebersichtOpen && (
            <ul
              tabIndex={0}
              className="dropdown-content menu p-2 shadow bg-base-100 rounded-box w-48 z-50 absolute"
            >
              <li>
                <Link
                  href="/uebersicht/schichten"
                  className={getLinkClasses("/uebersicht/schichten")}
                  onClick={() => setIsUebersichtOpen(false)}
                >
                  Schichten
                </Link>
              </li>
              <li>
                <Link
                  href="/meine-schichten"
                  className={getLinkClasses("/meine-schichten")}
                >
                  Meine Schichten
                </Link>
              </li>
              <li>
                <Link
                  href="/uebersicht/zeitstrahl"
                  className={getLinkClasses("/uebersicht/zeitstrahl")}
                  onClick={() => setIsUebersichtOpen(false)}
                >
                  Zeitstrahl
                </Link>
              </li>
              <li>
                <Link
                  href="/uebersicht/parkausweise"
                  className={getLinkClasses("/uebersicht/parkausweise")}
                  onClick={() => setIsUebersichtOpen(false)}
                >
                  Parkausweise
                </Link>
              </li>
              {isAdmin && settings?.raeumungActive && (
                <li>
                  <Link
                    href="/uebersicht/raeumungshelfer"
                    className={getLinkClasses("/uebersicht/raeumungshelfer")}
                    onClick={() => setIsUebersichtOpen(false)}
                  >
                    Räumungshelfer
                  </Link>
                </li>
              )}
              {isAdmin && (
                <li>
                  <Link
                    href="/uebersicht/sitzplaetze"
                    className={getLinkClasses("/uebersicht/sitzplaetze")}
                    onClick={() => setIsUebersichtOpen(false)}
                  >
                    Sitzplätze
                  </Link>
                </li>
              )}
              <li>
                <Link
                  href="/uebersicht/statistik"
                  className={getLinkClasses("/uebersicht/statistik")}
                  onClick={() => setIsUebersichtOpen(false)}
                >
                  Statistik
                </Link>
              </li>
            </ul>
          )}
        </div>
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
        <div className="flex flex-wrap gap-4 ml-8">
          {isAdmin && (
            <Link href="/schichten" className={getLinkClasses("/schichten")}>
              Positionen
            </Link>
          )}
          {isAdmin && (
            <Link
              href="/mitarbeiter"
              className={getLinkClasses("/mitarbeiter")}
            >
              Mitarbeiter
            </Link>
          )}
          {isAdmin && (
            <Link href="/settings" className={getLinkClasses("/settings")}>
              Einstellungen
            </Link>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      <nav className="navbar rounded-box shadow-base-300/20 shadow-sm">
        <div className="navbar-start">
          <Link
            className="link text-base-content hover:text-primary text-xl font-bold no-underline"
            href="#"
          >
            {appName}
          </Link>
        </div>
        {naviLinks()}

        <div className="navbar-end items-center gap-4">
          <div className="hidden md:inline-block">
            {!isAdmin && (
              <Link
                className="text-base-content hover:text-primary"
                href="/login"
              >
                Admin Login
              </Link>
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
            href="/einsatzplan"
            className={getLinkClasses("/einsatzplan")}
            onClick={closeDrawer}
          >
            Einsatzplan
          </Link>
          <div className="text-sm font-semibold text-gray-500 mt-2 mb-1">
            Übersicht
          </div>
          <Link
            href="/uebersicht/schichten"
            className={getLinkClasses("/uebersicht/schichten") + " ml-2"}
            onClick={closeDrawer}
          >
            Schichten
          </Link>
          <Link
            href="/meine-schichten"
            className={getLinkClasses("/uebersicht/meine-schichten") + " ml-2"}
            onClick={closeDrawer}
          >
            Meine Schichten
          </Link>
          <Link
            href="/uebersicht/zeitstrahl"
            className={getLinkClasses("/uebersicht/zeitstrahl") + " ml-2"}
            onClick={closeDrawer}
          >
            Zeitstrahl
          </Link>
          <Link
            href="/uebersicht/parkausweise"
            className={getLinkClasses("/uebersicht/parkausweise") + " ml-2"}
            onClick={closeDrawer}
          >
            Parkausweise
          </Link>
          {isAdmin && settings?.raeumungActive && (
            <Link
              href="/uebersicht/raeumungshelfer"
              className={
                getLinkClasses("/uebersicht/raeumungshelfer") + " ml-2"
              }
              onClick={closeDrawer}
            >
              Räumungshelfer
            </Link>
          )}
          {isAdmin && (
            <Link
              href="/uebersicht/sitzplaetze"
              className={getLinkClasses("/uebersicht/sitzplaetze") + " ml-2"}
              onClick={closeDrawer}
            >
              Sitzplätze
            </Link>
          )}
          <Link
            href="/uebersicht/statistik"
            className={getLinkClasses("/uebersicht/statistik") + " ml-2"}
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
                href="/schichten"
                className={getLinkClasses("/schichten")}
                onClick={closeDrawer}
              >
                Positionen
              </Link>
            )}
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
          {!isAdmin && (
            <Link
              className="text-base-content hover:text-primary"
              href="/login"
              onClick={closeDrawer}
            >
              Admin Login
            </Link>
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
    </>
  );
}
