"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useTenant } from "@/app/lib/TenantProvider";

export default function AdminGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { ready, isAdmin } = useTenant();

  useEffect(() => {
    if (ready && !isAdmin) {
      router.replace("/");
    }
  }, [ready, isAdmin, router]);

  if (!ready || !isAdmin) {
    return (
      <div className="flex justify-center items-center h-screen">
        <span className="loading loading-spinner loading-lg text-primary"></span>
      </div>
    );
  }

  return <>{children}</>;
}
