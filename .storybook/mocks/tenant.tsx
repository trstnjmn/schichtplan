import React from "react";
import type { UserRole } from "@/app/lib/types";

/**
 * Global erreichbare Mock-Konfiguration. Der Storybook-Decorator in
 * `.storybook/preview.tsx` setzt `role` aus dem Toolbar-Global.
 */
export const mockTenantConfig = {
  role: "admin" as UserRole,
  uid: "storybook-user",
  tenantId: "storybook-tenant",
};

export interface TenantContextValue {
  uid: string | null;
  tenantId: string | null;
  role: UserRole | null;
  ready: boolean;
  isAdmin: boolean;
  isHauptordner: boolean;
  isSysAdmin: boolean;
  isSysAdminAccount: boolean;
  setGuestTenant: (tenantId: string | null) => void;
}

export function TenantProvider({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

export function useTenant(): TenantContextValue {
  const { role, uid, tenantId } = mockTenantConfig;
  return {
    uid,
    tenantId,
    role,
    ready: true,
    isAdmin: role === "admin" || role === "sysadmin",
    isHauptordner: role === "hauptordner",
    isSysAdmin: role === "sysadmin",
    isSysAdminAccount: role === "sysadmin",
    setGuestTenant: () => undefined,
  };
}

export type { UserRole };
