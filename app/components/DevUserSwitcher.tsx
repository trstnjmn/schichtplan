"use client";

import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { signInWithEmailAndPassword, signOut } from "firebase/auth";
import { auth } from "@/app/lib/firebase";
import {
  DEV_USER_KEY,
  getDevAccounts,
  isDevMode,
} from "@/app/lib/devAccounts";

export default function DevUserSwitcher() {
  const accounts = getDevAccounts();
  const [mounted, setMounted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [signedInAs, setSignedInAs] = useState("");
  const [current, setCurrent] = useState(() =>
    typeof window !== "undefined"
      ? localStorage.getItem(DEV_USER_KEY) || accounts[0]?.key || ""
      : "",
  );

  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (!isDevMode()) return;
    return onAuthStateChanged(auth, (user) =>
      setSignedInAs(user ? `${user.email} (${user.uid.slice(0, 8)})` : "–"),
    );
  }, []);

  if (!mounted || !isDevMode() || accounts.length === 0) return null;

  const switchTo = async (key: string) => {
    const account = accounts.find((a) => a.key === key);
    if (!account || busy) return;
    setBusy(true);
    try {
      if (auth.currentUser) await signOut(auth);
      localStorage.setItem(DEV_USER_KEY, key);
      await signInWithEmailAndPassword(auth, account.email, account.password);
      setCurrent(key);
      window.location.reload();
    } catch (error) {
      console.error("Dev-User-Wechsel fehlgeschlagen:", error);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed bottom-2 left-2 z-[100] flex items-center gap-1 rounded bg-neutral text-neutral-content px-2 py-1 text-xs shadow-lg">
      <span className="font-semibold">DEV:</span>
      <span className="opacity-70">{signedInAs}</span>
      {accounts.map((account) => (
        <button
          key={account.key}
          className={`btn btn-xs ${
            current === account.key ? "btn-primary" : "btn-ghost"
          }`}
          onClick={() => switchTo(account.key)}
          disabled={busy}
        >
          {account.label}
        </button>
      ))}
      <button
        className="btn btn-xs btn-ghost"
        disabled={busy}
        onClick={async () => {
          localStorage.setItem(DEV_USER_KEY, "none");
          if (auth.currentUser) await signOut(auth);
          setCurrent("none");
          window.location.reload();
        }}
      >
        Aus
      </button>
      {current === "none" && (
        <span className="opacity-70">Auto-Login pausiert</span>
      )}
    </div>
  );
}
