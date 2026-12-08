"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { onSnapshot } from "firebase/firestore";
import { usePathname } from "next/navigation";
import { auth } from "@/app/lib/firebase";
import { userDoc } from "@/app/lib/firestorePaths";
import type { UserRole } from "@/app/lib/types";

export type { UserRole };

interface TenantContextValue {
  uid: string | null;
  tenantId: string | null;
  role: UserRole | null;
  ready: boolean;
  isAdmin: boolean;
  /** Darf die Schichtplanung öffnen, aber keine Positionen verwalten. */
  isHauptordner: boolean;
  isSysAdmin: boolean;
  /** True, wenn das Konto grundsätzlich Sysadmin ist - auch mit Tenant-Override. */
  isSysAdminAccount: boolean;
  /** Setzt den Tenant für Besucher ohne Firebase-Account (Passwort-Login). */
  setGuestTenant: (tenantId: string | null) => void;
}

const TenantContext = createContext<TenantContextValue | null>(null);

const GUEST_TENANT_KEY = "schichtplan_tenantId";
const TENANT_OVERRIDE_KEY = "schichtplan_tenant_override";

interface UserRecord {
  tenantId: string;
  role: UserRole;
}

export function TenantProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [uid, setUid] = useState<string | null>(null);
  const [userRecord, setUserRecord] = useState<UserRecord | null>(null);
  const [guestTenant, setGuestTenantState] = useState<string | null>(null);
  const [override, setOverride] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  // ?tenant=... erlaubt Sysadmins, eine Instanz zu öffnen. Der Override bleibt
  // über Seitenwechsel erhalten und wird auf /sysadmin wieder zurückgesetzt.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const fromUrl = new URLSearchParams(window.location.search).get("tenant");
    if (fromUrl) {
      sessionStorage.setItem(TENANT_OVERRIDE_KEY, fromUrl);
      setOverride(fromUrl);
    } else if (pathname === "/sysadmin" || pathname.startsWith("/sysadmin/")) {
      // Sysadmin-Seiten immer ohne Tenant-Override, sonst wird daraus Rolle 'admin'.
      sessionStorage.removeItem(TENANT_OVERRIDE_KEY);
      setOverride(null);
    } else {
      setOverride(sessionStorage.getItem(TENANT_OVERRIDE_KEY));
    }
  }, [pathname]);

  const setGuestTenant = useCallback((next: string | null) => {
    if (typeof window === "undefined") return;
    if (next) {
      localStorage.setItem(GUEST_TENANT_KEY, next);
    } else {
      localStorage.removeItem(GUEST_TENANT_KEY);
    }
    setGuestTenantState(next);
  }, []);

  useEffect(() => {
    let unsubUser: (() => void) | undefined;

    const unsubAuth = auth.onAuthStateChanged((user) => {
      unsubUser?.();
      unsubUser = undefined;
      setUserRecord(null);

      if (user) {
        setUid(user.uid);
        setReady(false);
        unsubUser = onSnapshot(
          userDoc(user.uid),
          (snap) => {
            if (snap.exists()) {
              const data = snap.data();
              setUserRecord({
                tenantId: (data.tenantId as string) || "",
                role: (data.role as UserRole) || "member",
              });
            } else {
              // Eingeloggter Account ohne Einladung darf keine Daten sehen.
              setUserRecord(null);
            }
            setReady(true);
          },
          (error) => {
            console.error("Fehler beim Laden der Mitgliedschaft:", error);
            setUserRecord(null);
            setReady(true);
          },
        );
      } else {
        setUid(null);
        setGuestTenantState(
          typeof window !== "undefined"
            ? localStorage.getItem(GUEST_TENANT_KEY)
            : null,
        );
        setReady(true);
      }
    });

    return () => {
      unsubAuth();
      unsubUser?.();
    };
  }, []);

  const { tenantId, role } = useMemo(() => {
    if (!uid) return { tenantId: guestTenant, role: null };
    if (!userRecord) return { tenantId: null, role: null };
    if (userRecord.role === "sysadmin") {
      return override
        ? { tenantId: override, role: "admin" as UserRole }
        : { tenantId: null, role: "sysadmin" as UserRole };
    }
    return { tenantId: userRecord.tenantId || null, role: userRecord.role };
  }, [uid, userRecord, guestTenant, override]);

  const value = useMemo<TenantContextValue>(
    () => ({
      uid,
      tenantId,
      role,
      ready,
      isAdmin: role === "admin" || role === "sysadmin",
      isHauptordner: role === "hauptordner",
      isSysAdmin: role === "sysadmin",
      isSysAdminAccount: userRecord?.role === "sysadmin",
      setGuestTenant,
    }),
    [uid, tenantId, role, ready, userRecord?.role, setGuestTenant],
  );

  return (
    <TenantContext.Provider value={value}>{children}</TenantContext.Provider>
  );
}

export function useTenant(): TenantContextValue {
  const ctx = useContext(TenantContext);
  if (!ctx) {
    throw new Error("useTenant must be used within a TenantProvider");
  }
  return ctx;
}
