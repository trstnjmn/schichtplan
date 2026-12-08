"use client";

import React from "react";
import { useI18n } from "@/app/lib/i18n";
import { useLogout } from "@/app/lib/useLogout";

export default function LogoutButton({ onLogout }: { onLogout?: () => void }) {
  const { t } = useI18n();
  const logout = useLogout();

  return (
    <button
      className="btn btn-secondary btn-circle btn-soft btn-outline"
      aria-label={t("nav.logout")}
      title={t("nav.logout")}
      onClick={() => {
        onLogout?.();
        void logout();
      }}
    >
      <span className="icon-[tabler--logout] size-8"></span>
    </button>
  );
}
