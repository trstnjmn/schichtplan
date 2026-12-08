"use client";

import { useCallback } from "react";
import { signOut } from "firebase/auth";
import { auth } from "@/app/lib/firebase";
import { useTenant } from "@/app/lib/TenantProvider";

const TENANT_OVERRIDE_KEY = "schichtplan_tenant_override";

/**
 * Gemeinsamer Logout für Admins, Firebase-Member und Gäste.
 * Löscht sowohl die Firebase-Session als auch den lokalen Gast-Login.
 */
export function useLogout() {
  const { uid, tenantId, setGuestTenant } = useTenant();

  return useCallback(async () => {
    if (uid) {
      try {
        await signOut(auth);
      } catch (error) {
        console.error("Fehler beim Abmelden von Firebase:", error);
      }
    }

    if (tenantId) {
      localStorage.removeItem(`schichtplan_auth_${tenantId}`);
      localStorage.removeItem(`schichtplan_hash_${tenantId}`);
    }
    localStorage.removeItem("isAuthenticated"); // Legacy-Key
    sessionStorage.removeItem(TENANT_OVERRIDE_KEY);
    setGuestTenant(null);

    // Voller Reload, damit ClientShell den Login-Status neu aufbaut.
    window.location.href = "/";
  }, [uid, tenantId, setGuestTenant]);
}
