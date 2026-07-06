"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function Uebersicht() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/uebersicht/schichten");
  }, [router]);

  return (
    <div className="flex justify-center items-center h-screen">
      <span className="loading loading-spinner loading-lg text-primary"></span>
    </div>
  );
}
