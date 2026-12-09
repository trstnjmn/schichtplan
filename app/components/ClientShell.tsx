"use client";

import React, { useEffect, useState } from "react";
import Header from "@/app/components/Header";
import { DataProvider } from "@/app/lib/DataProvider";
import { I18nProvider, useI18n } from "@/app/lib/i18n";
import { TenantProvider, useTenant } from "@/app/lib/TenantProvider";
import { getDoc } from "firebase/firestore";
import { publicAccessDoc } from "@/app/lib/firestorePaths";
import { auth } from "@/app/lib/firebase";
import {
  signInWithEmailAndPassword,
  browserLocalPersistence,
  browserSessionPersistence,
  setPersistence,
} from "firebase/auth";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { matchesPassword, sha256Hex } from "@/app/lib/password";
import DevAutoLogin from "@/app/components/DevAutoLogin";
import DevUserSwitcher from "@/app/components/DevUserSwitcher";
import { isDevMode } from "@/app/lib/devAccounts";

const authKey = (tenantId: string) => `schichtplan_auth_${tenantId}`;
const hashKey = (tenantId: string) => `schichtplan_hash_${tenantId}`;

function remember(tenantId: string, hash: string) {
  localStorage.setItem(authKey(tenantId), "true");
  localStorage.setItem(hashKey(tenantId), hash);
}

function ClientShellInner({ children }: { children: React.ReactNode }) {
  const { t } = useI18n();
  const pathname = usePathname();
  const router = useRouter();
  const { uid, role, tenantId, ready, isSysAdmin, setGuestTenant } =
    useTenant();

  const [authReady, setAuthReady] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // URL-Parameter auslesen (?tenant=...&password=...).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tenantParam = params.get("tenant");
    if (tenantParam) {
      setLoginId(tenantParam);
      setGuestTenant(tenantParam);
    }
    const pwParam = params.get("password") || params.get("pw");
    if (pwParam) setPassword(pwParam);
  }, [setGuestTenant, pathname]);

  // Login-Status für den aktuellen Tenant prüfen.
  useEffect(() => {
    if (!ready) return;
    let cancelled = false;

    const check = async () => {
      // Jeder eingeloggte Firebase-Account mit User-Dokument ist authentifiziert –
      // nicht nur Admins. Hauptordner und Member dürfen nicht als Gäste
      // behandelt werden (sonst blockiert das Instanz-Passwort den Login).
      if (uid && role) {
        setIsAuthenticated(true);
        setAuthReady(true);
        return;
      }
      if (!tenantId) {
        setIsAuthenticated(false);
        setAuthReady(true);
        return;
      }

      try {
        const snap = await getDoc(publicAccessDoc(tenantId));
        const hash = snap.exists() ? snap.data().appPasswordHash || "" : "";
        if (cancelled) return;

        if (!hash) {
          // Kein Passwort gesetzt: Instanz ist öffentlich lesbar.
          setIsAuthenticated(true);
          setAuthReady(true);
          return;
        }

        const params = new URLSearchParams(window.location.search);
        const urlPw = params.get("password") || params.get("pw");
        if (urlPw && (await sha256Hex(urlPw)) === hash) {
          remember(tenantId, hash);
          setIsAuthenticated(true);
          const url = new URL(window.location.href);
          url.searchParams.delete("password");
          url.searchParams.delete("pw");
          window.history.replaceState({}, "", url.toString());
          setAuthReady(true);
          return;
        }

        if (
          localStorage.getItem(authKey(tenantId)) === "true" &&
          localStorage.getItem(hashKey(tenantId)) === hash
        ) {
          setIsAuthenticated(true);
        }
      } catch (error) {
        console.error("Fehler beim Prüfen des Zugangs:", error);
      } finally {
        if (!cancelled) setAuthReady(true);
      }
    };

    check();
    return () => {
      cancelled = true;
    };
  }, [ready, tenantId, uid, role]);

  // Öffentliche Seiten ohne Zugangsprüfung.
  const isPublicPage =
    pathname === "/landingPage" || pathname === "/datenschutz";
  const showRegistration = pathname === "/admin-registrieren";

  // Besucher ohne Konto und ohne Zugangscode auf die Präsentationsseite
  // schicken. Freigabe-Links (?tenant=...) und der Anmelde-Button der
  // Landingpage (?login=1) bleiben erreichbar.
  useEffect(() => {
    if (!authReady || !ready || isAuthenticated || isPublicPage) return;
    if (showRegistration) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("tenant") || params.get("login") === "1") return;
    if (uid || tenantId) return;
    router.replace("/landingPage");
  }, [
    authReady,
    ready,
    isAuthenticated,
    isPublicPage,
    showRegistration,
    uid,
    tenantId,
    pathname,
    router,
  ]);

  // Sysadmin ohne geöffneten Tenant direkt zum Dashboard schicken.
  useEffect(() => {
    const isSysadminRoute =
      pathname === "/landingPage" ||
      pathname === "/datenschutz" ||
      pathname === "/sysadmin" ||
      pathname.startsWith("/sysadmin/") ||
      pathname === "/migration" ||
      pathname === "/admin-registrieren";
    const hasTenantParam =
      typeof window !== "undefined" &&
      Boolean(new URLSearchParams(window.location.search).get("tenant"));
    if (
      ready &&
      isSysAdmin &&
      !tenantId &&
      !hasTenantParam &&
      !isSysadminRoute
    ) {
      router.replace("/sysadmin");
    }
  }, [ready, isSysAdmin, tenantId, pathname, router]);

  const handleLogin = async () => {
    setError("");
    const value = loginId.trim();
    if (!value) {
      setError(t("login.tenantRequired"));
      return;
    }
    if (!password) {
      setError(t("login.passwordRequired"));
      return;
    }

    const isEmail = value.includes("@");
    setLoading(true);
    try {
      if (isEmail) {
        const persistence = rememberMe
          ? browserLocalPersistence
          : browserSessionPersistence;
        await setPersistence(auth, persistence);
        await signInWithEmailAndPassword(auth, value, password);
        // Rolle wird nach dem Login aus dem users-Dokument gelesen und
        // leitet ggf. noch nach /sysadmin weiter (s. Effect oben).
        window.location.href = "/schichten";
        return;
      }

      const snap = await getDoc(publicAccessDoc(value));
      if (!snap.exists()) {
        setError(t("login.tenantNotFound"));
        return;
      }
      const hash = snap.data().appPasswordHash || "";
      if (!(await matchesPassword(password, hash))) {
        setError(t("login.wrongPassword"));
        return;
      }
      remember(value, hash);
      setGuestTenant(value);
      setIsAuthenticated(true);
      const url = new URL(window.location.href);
      url.searchParams.set("tenant", value);
      url.searchParams.delete("password");
      url.searchParams.delete("pw");
      window.history.replaceState({}, "", url.toString());
    } catch {
      setError(isEmail ? t("login.firebaseError") : t("common.error"));
    } finally {
      setLoading(false);
    }
  };

  if (!authReady && !isPublicPage) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <span className="loading loading-spinner loading-lg text-primary"></span>
      </div>
    );
  }

  if (!isAuthenticated && !showRegistration && !isPublicPage) {
    const notInvited = !!uid && ready && !tenantId;
    return (
      <div className="fixed inset-0 bg-base-200 flex items-center justify-center z-50 p-4">
        <div className="lg:w-1/5 md:w-1/3">
          <div className="card bg-base-100 shadow-xl p-4 min-h-[280px] flex flex-col border border-base-300">
            <div className="card-header p-0">
              <h2 className="card-title">{t("login.accessRequired")}</h2>
            </div>
            <div className="card-body p-0 flex-1 flex flex-col justify-center">
              <div className="divider my-0"></div>
              {notInvited && (
                <div className="text-error text-sm mb-2">
                  <p>{t("login.notInvited")}</p>
                  {isDevMode() && (
                    <p className="font-mono text-xs mt-1">UID: {uid}</p>
                  )}
                </div>
              )}
              <div className="flex flex-col items-center gap-2 mt-4">
                <p className="text-sm text-muted text-center">
                  {t("login.loginHint")}
                </p>
                <label className="w-full text-sm" htmlFor="gate-login-id">
                  {t("login.idLabel")}
                  <input
                    id="gate-login-id"
                    type="text"
                    className="input input-bordered mt-1 w-full text-center"
                    placeholder={t("login.idPlaceholder")}
                    value={loginId}
                    onChange={(e) => setLoginId(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") void handleLogin();
                    }}
                    autoComplete="username"
                    aria-invalid={!!error}
                    aria-describedby={error ? "gate-error" : undefined}
                  />
                </label>
                <label className="w-full text-sm" htmlFor="gate-password">
                  {t("login.password")}
                  <input
                    id="gate-password"
                    type="password"
                    className="input input-bordered mt-1 w-full text-center"
                    placeholder={t("login.passwordPlaceholder")}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") void handleLogin();
                    }}
                    autoComplete="current-password"
                    aria-invalid={!!error}
                    aria-describedby={error ? "gate-error" : undefined}
                  />
                </label>
                <label
                  className="flex items-center gap-2 text-sm"
                  htmlFor="gate-remember"
                >
                  <input
                    id="gate-remember"
                    type="checkbox"
                    className="checkbox checkbox-sm"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                  />
                  {t("login.rememberMe")}
                </label>
                {error && (
                  <p
                    id="gate-error"
                    role="alert"
                    className="text-error text-sm"
                  >
                    {error}
                  </p>
                )}
                <button
                  className="btn btn-accent w-full"
                  onClick={() => void handleLogin()}
                  disabled={loading}
                >
                  {loading ? (
                    <span className="loading loading-spinner loading-sm"></span>
                  ) : (
                    t("login.signIn")
                  )}
                </button>
                <Link
                  href="/landingPage"
                  className="link link-primary text-sm mt-1"
                >
                  {t("landing.back")}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <DataProvider>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:start-2 focus:top-2 focus:z-[200] focus:rounded focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-content"
      >
        {t("common.skipToContent")}
      </a>
      {!isPublicPage && <Header />}
      <main id="main-content">{children}</main>
    </DataProvider>
  );
}

export default function ClientShell({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <I18nProvider>
      <TenantProvider>
        <DevAutoLogin />
        <ClientShellInner>{children}</ClientShellInner>
        <DevUserSwitcher />
      </TenantProvider>
    </I18nProvider>
  );
}
