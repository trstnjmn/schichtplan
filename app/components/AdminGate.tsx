"use client";

import { useEffect, useState } from "react";
import { auth } from "@/app/lib/firebase";
import { useRouter } from "next/navigation";

export default function AdminGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      if (user) {
        setIsAdmin(true);
      } else {
        setIsAdmin(false);
        router.replace("/meine-schichten");
      }
    });
    return unsubscribe;
  }, [router]);

  if (isAdmin === null) {
    return (
      <div className="flex justify-center items-center h-screen">
        <span className="loading loading-spinner loading-lg text-primary"></span>
      </div>
    );
  }

  if (!isAdmin) return null;

  return <>{children}</>;
}
