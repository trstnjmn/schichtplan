"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useTenant } from "@/app/lib/TenantProvider";
import { useI18n } from "@/app/lib/i18n";

/** Erlaubt Admins und Hauptordnern den Zugriff auf Abteilungs-Seiten. */
export default function DepartmentGate({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { ready, isAdmin, isHauptordner } = useTenant();
  const { t } = useI18n();
  const canView = isAdmin || isHauptordner;

  useEffect(() => {
    if (ready && !canView) router.replace("/");
  }, [ready, canView, router]);

  if (!ready || !canView) {
    return (
      <div className="flex justify-center items-center h-screen">
        <span className="loading loading-spinner loading-lg text-primary"></span>
        <p className="ml-2">{t("common.loading")}</p>
      </div>
    );
  }

  return <>{children}</>;
}
