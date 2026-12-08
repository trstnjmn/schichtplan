"use client";

import React from "react";
import Link from "next/link";
import DepartmentGate from "@/app/components/DepartmentGate";
import DepartmentInfoCard from "@/app/components/DepartmentInfoCard";
import ExternalLinksCard from "@/app/components/ExternalLinksCard";
import TeamsList from "@/app/settings/TeamsList";
import { useTenant } from "@/app/lib/TenantProvider";
import { useI18n } from "@/app/lib/i18n";

export default function AbteilungPage() {
  const { isAdmin } = useTenant();
  const { t } = useI18n();

  return (
    <DepartmentGate>
      <div className="p-4 bg-base-200 space-y-8">
        <h1 className="text-2xl font-bold">{t("nav.abteilung")}</h1>

        <section>
          <h2 className="text-2xl font-bold mb-3">{t("abteilung.teams")}</h2>
          <TeamsList limited={!isAdmin} />
        </section>

        <section>
          <h2 className="text-2xl font-bold mb-3">{t("abteilung.info")}</h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
            <DepartmentInfoCard />
            <ExternalLinksCard />
          </div>
        </section>

        <section>
          <Link href="/mitarbeiter" className="btn btn-primary">
            {t("abteilung.toEmployees")}
          </Link>
        </section>
      </div>
    </DepartmentGate>
  );
}
