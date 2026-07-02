"use client";

import React, { useState, useEffect } from "react";
import Header from "@/app/components/Header";
import { DataProvider } from "@/app/lib/DataProvider";

export default function ClientShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const CORRECT_PASSWORD = process.env.NEXT_PUBLIC_APP_PASSWORD;

  useEffect(() => {
    if (typeof window !== "undefined") {
      const storedAuth = localStorage.getItem("isAuthenticated");
      if (storedAuth === "true") {
        setIsAuthenticated(true);
      }
      setLoading(false);
    }
  }, []);

  const handleLogin = () => {
    if (password === CORRECT_PASSWORD) {
      setIsAuthenticated(true);
      setError("");
      if (typeof window !== "undefined") {
        localStorage.setItem("isAuthenticated", "true");
      }
    } else {
      setError("Falsches Passwort. Bitte versuche es erneut.");
      setPassword("");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <span className="loading loading-spinner loading-lg text-primary"></span>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="fixed inset-0 bg-base-200 flex items-center justify-center z-50">
        <div className="lg:w-1/5 md:w-1/3">
          <div className="card w-full shadow-xl bg-base-100 p-4">
            <div className="card-header p-0">
              <h2 className="card-title">Zugriff benötigt</h2>
            </div>
            <div className="card-body p-0">
              <div className="divider my-2"></div>
              <p className="text-center mt-2">
                Gib bitte das Passwort ein, welches du von deinem Hauptordner
                bekommen hast.
              </p>
              <input
                type="password"
                placeholder="Passwort eingeben"
                className="input input-bordered w-full max-w-xs mt-6 text-center border"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    handleLogin();
                  }
                }}
              />
              {error && <p className="text-error text-sm mt-2">{error}</p>}
              <div className="card-actions justify-end">
                <button className="btn btn-accent" onClick={handleLogin}>
                  Anmelden
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <DataProvider>
      <Header />
      {children}
    </DataProvider>
  );
}
