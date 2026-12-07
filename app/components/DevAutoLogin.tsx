"use client";

import { useEffect, useRef } from "react";
import { onAuthStateChanged, signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "@/app/lib/firebase";
import {
  DEV_USER_KEY,
  getDevAccounts,
  isDevMode,
} from "@/app/lib/devAccounts";

export default function DevAutoLogin() {
  const attempted = useRef(false);

  useEffect(() => {
    if (!isDevMode()) return;
    const accounts = getDevAccounts();
    if (accounts.length === 0) return;
    // "none" pausiert den Auto-Login, z. B. für Registrierungen.
    if (localStorage.getItem(DEV_USER_KEY) === "none") return;

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user || attempted.current) return;
      attempted.current = true;
      const key =
        typeof window !== "undefined"
          ? localStorage.getItem(DEV_USER_KEY) || accounts[0].key
          : accounts[0].key;
      const account = accounts.find((a) => a.key === key) || accounts[0];
      signInWithEmailAndPassword(auth, account.email, account.password).catch(
        (error) => {
          console.error("Dev-Auto-Login fehlgeschlagen:", error);
        },
      );
    });

    return unsubscribe;
  }, []);

  return null;
}
