"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useTenant } from "@/app/lib/TenantProvider";

/** Erlaubt Admins und Hauptordnern den Zugriff auf die Schichtplanung. */
export default function PlanningGate({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { ready, isAdmin, isHauptordner } = useTenant();
  const canPlan = isAdmin || isHauptordner;

  useEffect(() => {
    if (ready && !canPlan) {
      router.replace("/");
    }
  }, [ready, canPlan, router]);

  if (!ready || !canPlan) {
    return (
      <div className="flex justify-center items-center h-screen">
        <span className="loading loading-spinner loading-lg text-primary"></span>
      </div>
    );
  }

  return <>{children}</>;
}
