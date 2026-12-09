"use client";

import React, { useEffect, useState } from "react";
import { signInWithEmailAndPassword, signOut } from "firebase/auth";
import { DEV_USER_KEY, isDevMode } from "@/app/lib/devAccounts";
import { getDoc } from "firebase/firestore";
import { auth } from "@/app/lib/firebase";
import { inviteDoc } from "@/app/lib/firestorePaths";
import { AdminInvite } from "@/app/lib/types";
import { useI18n } from "@/app/lib/i18n";
import { useTenant } from "@/app/lib/TenantProvider";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function AdminRegistrieren() {
  const { t } = useI18n();
  const router = useRouter();
  const { uid } = useTenant();
  const [code, setCode] = useState("");
  const [invite, setInvite] = useState<AdminInvite | null>(null);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const codeParam = params.get("code") || "";
    if (codeParam) {
      setCode(codeParam);
      void loadInvite(codeParam);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadInvite = async (inviteCode: string) => {
    setError("");
    setInvite(null);
    if (!inviteCode.trim()) return;
    try {
      const snap = await getDoc(inviteDoc(inviteCode.trim()));
      if (!snap.exists()) {
        setError(t("register.inviteNotFound"));
        return;
      }
      const data = snap.data() as AdminInvite;
      if (data.usedBy) {
        setError(t("register.inviteUsed"));
        return;
      }
      setInvite(data);
      setEmail(data.email || "");
      setName(data.name || "");
    } catch {
      setError(t("common.error"));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invite || !code || !email) return;
    if (invite.email && invite.email !== email) {
      setError(t("register.emailNotInvited"));
      return;
    }
    const existingUser = auth.currentUser;
    if (!existingUser && !password) return;
    setLoading(true);
    setError("");
    try {
      let idToken: string | undefined;

      if (existingUser) {
        if (existingUser.email !== email) {
          setError(t("register.emailMismatch"));
          setLoading(false);
          return;
        }
        idToken = await existingUser.getIdToken();
      } else {
        // Bestehendes Konto: mit den eingegebenen Daten anmelden und Token
        // an die API senden. Schlägt das fehl, legt die API ein neues Konto an.
        try {
          const credential = await signInWithEmailAndPassword(
            auth,
            email,
            password,
          );
          idToken = await credential.user.getIdToken();
        } catch (signInError) {
          const signInCode = (signInError as { code?: string }).code;
          if (
            signInCode !== "auth/user-not-found" &&
            signInCode !== "auth/wrong-password" &&
            signInCode !== "auth/invalid-credential"
          ) {
            throw signInError;
          }
        }
      }

      const response = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, email, name, password, idToken }),
      });
      const data = await response.json();
      if (!response.ok) {
        if (response.status === 409) {
          setError(t("register.emailInUseHint"));
          setLoading(false);
          return;
        }
        if (response.status === 404) {
          setError(t("register.inviteNotFound"));
          setLoading(false);
          return;
        }
        throw new Error(data.error || t("register.failed"));
      }

      // Immer abmelden und direkt zum Login schicken.
      if (isDevMode()) localStorage.setItem(DEV_USER_KEY, "none");
      await signOut(auth);
      router.replace("/?admin=1");
    } catch (err) {
      console.error("Registrierung fehlgeschlagen:", err);
      setError((err as Error).message || t("register.failed"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="card w-full max-w-md bg-base-100 shadow-xl">
        <div className="card-body">
          <h1 className="card-title">{t("register.title")}</h1>
          <form className="flex flex-col gap-3" onSubmit={handleSubmit}>
            <label className="label-text" htmlFor="register-code">
              {t("register.inviteCode")}
            </label>
            <div className="flex gap-2">
              <input
                id="register-code"
                className="input input-bordered w-full"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                onBlur={() => void loadInvite(code)}
              />
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => void loadInvite(code)}
              >
                {t("common.confirm")}
              </button>
            </div>

            {invite && (
              <>
                <p className="text-sm text-base-content/70">
                  {t("register.invitedFor")}: {invite.tenantId} (
                  {invite.role === "sysadmin"
                    ? t("register.roleSysadmin")
                    : invite.role === "hauptordner"
                      ? t("register.roleHauptordner")
                      : t("register.roleAdmin")}
                  )
                </p>
                {uid && (
                  <p className="text-sm text-info">
                    {t("register.existingAccountHint")}
                  </p>
                )}
                <label className="label-text" htmlFor="register-email">
                  {t("login.email")}
                </label>
                <input
                  id="register-email"
                  type="email"
                  className="input input-bordered w-full"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
                <label className="label-text" htmlFor="register-name">
                  {t("register.name")}
                </label>
                <input
                  id="register-name"
                  type="text"
                  className="input input-bordered w-full"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t("register.namePlaceholder")}
                  maxLength={100}
                  required
                />
                {!uid && (
                  <>
                    <label className="label-text" htmlFor="register-password">
                      {t("login.password")}
                    </label>
                    <input
                      id="register-password"
                      type="password"
                      className="input input-bordered w-full"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      minLength={6}
                    />
                  </>
                )}
                <button
                  className="btn btn-primary"
                  type="submit"
                  disabled={loading}
                >
                  {loading
                    ? t("common.saving")
                    : uid
                      ? t("register.linkAccount")
                      : t("register.create")}
                </button>
              </>
            )}
            {error && (
              <p role="alert" className="text-error text-sm">
                {error}
              </p>
            )}
            {error === t("register.emailInUseHint") && (
              <Link href="/?admin=1" className="link link-primary text-sm">
                {t("login.adminLogin")}
              </Link>
            )}
            {uid && isDevMode() && (
              <button
                type="button"
                className="btn btn-sm btn-ghost"
                onClick={async () => {
                  localStorage.setItem(DEV_USER_KEY, "none");
                  await signOut(auth);
                  window.location.reload();
                }}
              >
                {t("register.useOtherAccount")}
              </button>
            )}
            <Link href="/" className="link link-primary text-sm">
              {t("common.back")}
            </Link>
          </form>
        </div>
      </div>
    </div>
  );
}
