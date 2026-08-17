"use client";

import { useRouter } from "next/navigation";
import { auth } from "@/app/lib/firebase";
import React from "react";

export default function LogoutButton() {
  const router = useRouter();

  const handleLogout = async () => {
    try {
      await auth.signOut();
      router.push("/");
    } catch (error) {
      console.error("Fehler beim Ausloggen:", error);
    }
  };

  return (
    <button
      className="btn btn-secondary btn-circle btn-soft btn-outline"
      onClick={handleLogout}
    >
      <span className="icon-[tabler--logout] size-8"></span>
    </button>
  );
}
