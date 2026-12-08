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
  signOut,
} from "firebase/auth";
import { usePathname, useRouter } from "next/navigation";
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
  const { uid, tenantId, ready, isAdmin, isSysAdmin, setGuestTenant } =
    useTenant();

  const [authReady, setAuthReady] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [tenantInput, setTenantInput] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [adminRememberMe, setAdminRememberMe] = useState(false);
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminError, setAdminError] = useState("");

  // URL-Parameter auslesen (?tenant=...&password=...&admin=1).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tenantParam = params.get("tenant");
    if (tenantParam) {
      setTenantInput(tenantParam);
      setGuestTenant(tenantParam);
    }
    const pwParam = params.get("password") || params.get("pw");
    if (pwParam) setPassword(pwParam);
    setShowAdminLogin(params.get("admin") === "1");
  }, [setGuestTenant, pathname]);

  // Login-Status für den aktuellen Tenant prüfen.
  useEffect(() => {
    if (!ready) return;
    let cancelled = false;

    const check = async () => {
      if (isAdmin) {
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
  }, [ready, tenantId, isAdmin]);

  // Sysadmin ohne geöffneten Tenant direkt zum Dashboard schicken.
  useEffect(() => {
    const isSysadminRoute =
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
    const tid = tenantInput.trim();
    if (!tid) {
      setError(t("login.tenantRequired"));
      return;
    }
    try {
      const snap = await getDoc(publicAccessDoc(tid));
      if (!snap.exists()) {
        setError(t("login.tenantNotFound"));
        return;
      }
      const hash = snap.data().appPasswordHash || "";
      if (!(await matchesPassword(password, hash))) {
        setError(t("login.wrongPassword"));
        return;
      }
      remember(tid, hash);
      setGuestTenant(tid);
      setIsAuthenticated(true);
      const url = new URL(window.location.href);
      url.searchParams.set("tenant", tid);
      url.searchParams.delete("password");
      url.searchParams.delete("pw");
      window.history.replaceState({}, "", url.toString());
    } catch {
      setError(t("common.error"));
    }
  };

  const handleAdminLogin = async () => {
    if (!adminEmail || !adminPassword) {
      setAdminError(t("login.emailRequired"));
      return;
    }
    setAdminLoading(true);
    setAdminError("");
    try {
      const persistence = adminRememberMe
        ? browserLocalPersistence
        : browserSessionPersistence;
      await setPersistence(auth, persistence);
      await signInWithEmailAndPassword(auth, adminEmail, adminPassword);
      window.location.href = "/schichten";
    } catch {
      setAdminError(t("login.firebaseError"));
    } finally {
      setAdminLoading(false);
    }
  };

  const handleLogout = async () => {
    if (uid) await signOut(auth);
    if (tenantId) {
      localStorage.removeItem(authKey(tenantId));
      localStorage.removeItem(hashKey(tenantId));
    }
    setIsAuthenticated(false);
    setGuestTenant(null);
    setTenantInput("");
    setPassword("");
    window.location.href = "/";
  };

  if (!authReady) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <span className="loading loading-spinner loading-lg text-primary"></span>
      </div>
    );
  }

  // Die Registrierungsseite muss auch ohne freigeschaltetes Konto erreichbar sein.
  const showRegistration = pathname === "/admin-registrieren";

  if (!isAuthenticated && !showRegistration) {
    const notInvited = !!uid && ready && !tenantId;
    return (
      <div className="fixed inset-0 bg-base-200 flex items-center justify-center z-50 p-4">
        <div className="lg:w-1/5 md:w-1/3">
          <div className="flex rounded-t-lg overflow-hidden border border-b-0 border-base-300">
            <button
              className={`flex-1 py-2 text-sm font-semibold transition-colors ${
                !showAdminLogin
                  ? "bg-primary text-primary-content"
                  : "bg-base-100 text-base-content hover:bg-base-200"
              }`}
              onClick={() => setShowAdminLogin(false)}
            >
              {t("login.user")}
            </button>
            <button
              className={`flex-1 py-2 text-sm font-semibold transition-colors ${
                showAdminLogin
                  ? "bg-primary text-primary-content"
                  : "bg-base-100 text-base-content hover:bg-base-200"
              }`}
              onClick={() => setShowAdminLogin(true)}
            >
              {t("login.admin")}
            </button>
          </div>

          <div className="card bg-base-100 shadow-xl p-4 min-h-[280px] flex flex-col rounded-t-none border border-base-300">
            <div className="card-header p-0">
              <h2 className="card-title">
                {showAdminLogin
                  ? t("login.adminLogin")
                  : t("login.accessRequired")}
              </h2>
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
              {!showAdminLogin ? (
                <div className="flex flex-col items-center gap-2 mt-4">
                  <p className="text-sm text-gray-500">
                    {t("login.enterPassword")}
                  </p>
                  <input
                    type="text"
                    className="input input-bordered w-full text-center"
                    placeholder={t("login.tenantPlaceholder")}
                    value={tenantInput}
                    onChange={(e) => setTenantInput(e.target.value)}
                  />
                  <input
                    type="password"
                    className="input input-bordered w-full text-center"
                    placeholder={t("login.passwordPlaceholder")}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleLogin();
                    }}
                  />
                  {error && <p className="text-error text-sm">{error}</p>}
                  <button
                    className="btn btn-accent w-full"
                    onClick={handleLogin}
                  >
                    {t("login.signIn")}
                  </button>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2 mt-4">
                  <p className="text-sm text-gray-500">
                    {t("login.signInWithFirebase")}
                  </p>
                  <input
                    type="email"
                    className="input input-bordered w-full text-center"
                    placeholder={t("login.email")}
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                  />
                  <input
                    type="password"
                    className="input input-bordered w-full text-center"
                    placeholder={t("login.password")}
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleAdminLogin();
                    }}
                  />
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      className="checkbox checkbox-sm"
                      checked={adminRememberMe}
                      onChange={(e) => setAdminRememberMe(e.target.checked)}
                    />
                    <span className="text-sm">{t("login.rememberMe")}</span>
                  </div>
                  {adminError && (
                    <p className="text-error text-sm">{adminError}</p>
                  )}
                  <button
                    className="btn btn-accent w-full"
                    onClick={handleAdminLogin}
                    disabled={adminLoading}
                  >
                    {adminLoading ? (
                      <span className="loading loading-spinner loading-sm"></span>
                    ) : (
                      t("login.signIn")
                    )}
                  </button>
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={handleLogout}
                  >
                    {t("nav.logout")}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <DataProvider>
      <Header />
      {children}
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
