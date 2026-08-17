"use client";

import React, { useState, useEffect } from "react";
import Header from "@/app/components/Header";
import { DataProvider } from "@/app/lib/DataProvider";
import { I18nProvider, useI18n } from "@/app/lib/i18n";
import { doc, getDoc } from "firebase/firestore";
import { db, auth } from "@/app/lib/firebase";
import {
  signInWithEmailAndPassword,
  browserLocalPersistence,
  browserSessionPersistence,
  setPersistence,
} from "firebase/auth";

const SETTINGS_DOC_ID = "app_settings";
const STORAGE_AUTH = "isAuthenticated";
const STORAGE_PW_HASH = "appPasswordHash";

async function fetchAppPassword(): Promise<string> {
  try {
    const snap = await getDoc(doc(db, "settings", SETTINGS_DOC_ID));
    if (snap.exists()) {
      return snap.data().appPassword || "";
    }
  } catch {
    console.error("Error loading app password");
  }
  return "";
}

function hashString(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  return hash.toString(36);
}

function ClientShellInner({ children }: { children: React.ReactNode }) {
  const { t } = useI18n();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [appPassword, setAppPassword] = useState<string | null>(null);

  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminError, setAdminError] = useState("");
  const [adminRememberMe, setAdminRememberMe] = useState(false);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      setIsAdmin(!!user);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    async function init() {
      if (typeof window === "undefined") return;

      const storedAuth = localStorage.getItem(STORAGE_AUTH);
      const storedHash = localStorage.getItem(STORAGE_PW_HASH);
      const fw = await fetchAppPassword();

      setAppPassword(fw);

      const urlParams = new URLSearchParams(window.location.search);
      const urlPw = urlParams.get("password") || urlParams.get("pw");
      const openAdminTab = urlParams.get("admin") === "1";

      if (openAdminTab) {
        setShowAdminLogin(true);
        const url = new URL(window.location.href);
        url.searchParams.delete("admin");
        window.history.replaceState({}, "", url.toString());
      }

      if (urlPw && fw && urlPw === fw) {
        setIsAuthenticated(true);
        localStorage.setItem(STORAGE_AUTH, "true");
        localStorage.setItem(STORAGE_PW_HASH, hashString(fw));
        const url = new URL(window.location.href);
        url.searchParams.delete("password");
        url.searchParams.delete("pw");
        window.history.replaceState({}, "", url.toString());
        setLoading(false);
        return;
      }

      if (storedAuth === "true") {
        if (fw && storedHash !== hashString(fw)) {
          localStorage.removeItem(STORAGE_AUTH);
          localStorage.removeItem(STORAGE_PW_HASH);
          setLoading(false);
          return;
        }
        setIsAuthenticated(true);
        setLoading(false);
        return;
      }

      if (!fw) {
        setIsAuthenticated(true);
        setLoading(false);
        return;
      }

      setLoading(false);
    }

    init();
  }, []);

  useEffect(() => {
    if (isAdmin && appPassword !== null && !isAuthenticated) {
      setIsAuthenticated(true);
      if (typeof window !== "undefined") {
        localStorage.setItem(STORAGE_AUTH, "true");
        if (appPassword) {
          localStorage.setItem(STORAGE_PW_HASH, hashString(appPassword));
        }
      }
    }
  }, [isAdmin, appPassword, isAuthenticated]);

  const handleLogin = () => {
    if (!appPassword) {
      setIsAuthenticated(true);
      return;
    }
    if (password === appPassword) {
      setIsAuthenticated(true);
      setError("");
      if (typeof window !== "undefined") {
        localStorage.setItem(STORAGE_AUTH, "true");
        localStorage.setItem(STORAGE_PW_HASH, hashString(appPassword));
      }
    } else {
      setError(t("login.wrongPassword"));
      setPassword("");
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
      if (typeof window !== "undefined") {
        localStorage.setItem(STORAGE_AUTH, "true");
        if (appPassword) {
          localStorage.setItem(STORAGE_PW_HASH, hashString(appPassword));
        }
      }
      window.location.href = "/schichten";
    } catch {
      setAdminError(t("login.firebaseError"));
    } finally {
      setAdminLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <span className="loading loading-spinner loading-lg text-primary"></span>
      </div>
    );
  }

  if (!isAuthenticated) {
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
              onClick={() => {
                if (localStorage.getItem(STORAGE_PW_HASH)) {
                  localStorage.setItem(STORAGE_AUTH, "true");
                  setIsAuthenticated(true);
                  return;
                }
                setShowAdminLogin(false);
              }}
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

          {!showAdminLogin ? (
            <div className="card bg-base-100 shadow-xl p-4 min-h-[280px] flex flex-col rounded-t-none border border-base-300">
              <div className="card-header p-0">
                <h2 className="card-title">{t("login.accessRequired")}</h2>
              </div>
              <div className="card-body p-0 flex-1 flex flex-col justify-center">
                <div className="divider my-0"></div>
                <div className="flex flex-col items-center gap-2 mt-4">
                  <p className="text-sm text-gray-500">
                    {t("login.enterPassword")}
                  </p>
                  <input
                    type="password"
                    placeholder={t("login.passwordPlaceholder")}
                    className="input input-bordered w-full text-center border"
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
              </div>
            </div>
          ) : (
            <div className="card bg-base-100 shadow-xl p-4 min-h-[280px] flex flex-col rounded-t-none border border-base-300">
              <div className="card-header p-0 flex justify-between items-center">
                <h2 className="card-title">{t("login.adminLogin")}</h2>
                <button
                  className="link link-primary text-xs"
                  onClick={() => {
                    if (localStorage.getItem(STORAGE_PW_HASH)) {
                      localStorage.setItem(STORAGE_AUTH, "true");
                      setIsAuthenticated(true);
                      return;
                    }
                    setShowAdminLogin(false);
                  }}
                >
                  {t("common.back")}
                </button>
              </div>
              <div className="card-body p-0 flex-1 flex flex-col justify-center">
                <div className="divider my-0"></div>
                <div className="flex flex-col items-center gap-2 mt-4">
                  <p className="text-sm text-gray-500">
                    {t("login.signInWithFirebase")}
                  </p>
                  <input
                    type="email"
                    placeholder={t("login.email")}
                    className="input input-bordered w-full text-center border"
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                  />
                  <input
                    type="password"
                    placeholder={t("login.password")}
                    className="input input-bordered w-full text-center border"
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
                </div>
              </div>
            </div>
          )}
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
      <ClientShellInner>{children}</ClientShellInner>
    </I18nProvider>
  );
}
