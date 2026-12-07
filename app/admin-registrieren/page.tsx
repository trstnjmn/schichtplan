"use client";

import React, { useEffect, useState } from "react";
import { createUserWithEmailAndPassword, signOut } from "firebase/auth";
import { DEV_USER_KEY, isDevMode } from "@/app/lib/devAccounts";
import {
  deleteField,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { auth, db } from "@/app/lib/firebase";
import {
  inviteDoc,
  publicAccessDoc,
  settingsDoc,
  userDoc,
} from "@/app/lib/firestorePaths";
import { AdminInvite, UserRole } from "@/app/lib/types";
import { defaultAppSettings } from "@/app/lib/defaultSettings";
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
    } catch {
      setError(t("common.error"));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invite || !code || !email) return;
    const existingUser = auth.currentUser;
    if (!existingUser && !password) return;
    setLoading(true);
    setError("");
    try {
      let uid: string;
      if (existingUser) {
        // Bestehendes Firebase-Konto mit der Einladung verknüpfen.
        if (existingUser.email !== email) {
          setError(t("register.emailMismatch"));
          setLoading(false);
          return;
        }
        uid = existingUser.uid;
      } else {
        const credential = await createUserWithEmailAndPassword(
          auth,
          email,
          password,
        );
        uid = credential.user.uid;
      }
      const role: UserRole = invite.role || "admin";

      await setDoc(userDoc(uid), {
        email,
        tenantId: invite.tenantId,
        role,
        inviteCode: code,
        createdAt: serverTimestamp(),
      });
      await updateDoc(inviteDoc(code), {
        usedBy: uid,
        usedAt: serverTimestamp(),
      });
      await updateDoc(userDoc(uid), { inviteCode: deleteField() });

      // Default-Settings anlegen, falls die Instanz noch keine hat.
      const tenantSnap = await getDoc(doc(db, "tenants", invite.tenantId));
      if (!tenantSnap.exists()) {
        await setDoc(doc(db, "tenants", invite.tenantId), {
          appName: invite.tenantId,
          createdBy: uid,
          createdAt: serverTimestamp(),
        });
      }
      const settingsSnap = await getDoc(settingsDoc(invite.tenantId));
      if (!settingsSnap.exists()) {
        await setDoc(settingsDoc(invite.tenantId), defaultAppSettings());
      }
      const publicSnap = await getDoc(publicAccessDoc(invite.tenantId));
      if (!publicSnap.exists()) {
        await setDoc(publicAccessDoc(invite.tenantId), {
          appPasswordHash: "",
        });
      }

      // Immer abmelden und direkt zum Admin-Login schicken.
      if (isDevMode()) localStorage.setItem(DEV_USER_KEY, "none");
      await signOut(auth);
      router.replace("/?admin=1");
    } catch (err) {
      console.error("Registrierung fehlgeschlagen:", err);
      setError(t("register.failed"));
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
              <label className="label-text">{t("register.inviteCode")}</label>
              <div className="flex gap-2">
                <input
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
                  <p className="text-sm text-base-content/60">
                    {t("register.invitedFor")}: {invite.tenantId} (
                    {invite.role === "sysadmin"
                      ? t("register.roleSysadmin")
                      : t("register.roleAdmin")})
                  </p>
                  {uid && (
                    <p className="text-sm text-info">
                      {t("register.existingAccountHint")}
                    </p>
                  )}
                  <label className="label-text">{t("login.email")}</label>
                  <input
                    type="email"
                    className="input input-bordered w-full"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                  {!uid && (
                    <>
                      <label className="label-text">
                        {t("login.password")}
                      </label>
                      <input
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
              {error && <p className="text-error text-sm">{error}</p>}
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
