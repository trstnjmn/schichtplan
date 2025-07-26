'use client';

import React, { useState, useEffect } from 'react';
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Header from "@/app/components/Header";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export default function RootLayout({
                                     children,
                                   }: Readonly<{
  children: React.ReactNode;
}>) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
    const CORRECT_PASSWORD = process.env.NEXT_PUBLIC_APP_PASSWORD;

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const storedAuth = localStorage.getItem('isAuthenticated');
      if (storedAuth === 'true') {
        setIsAuthenticated(true);
      }
      setLoading(false);
    }
  }, []);

  const handleLogin = () => {
    if (password === CORRECT_PASSWORD) {
      setIsAuthenticated(true);
      setError('');
      if (typeof window !== 'undefined') {
        localStorage.setItem('isAuthenticated', 'true');
      }
    } else {
      setError('Falsches Passwort. Bitte versuchen Sie es erneut.');
      setPassword('');
    }
  };

  if (loading) {
    return (
        <html lang="de" className='bg-base-200'>
        <body className={`${geistSans.variable} ${geistMono.variable} antialiased flex items-center justify-center min-h-screen`}>
        <span className="loading loading-spinner loading-lg text-primary"></span>
        </body>
        </html>
    );
  }

  if (!isAuthenticated) {
    return (
        <html lang="de">
        <body className={`${geistSans.variable} ${geistMono.variable} antialiased flex items-center justify-center min-h-screen`}>
        <div className='card rounded-lg m-8 border'>
          <div className='card-body justify-center items-center bg-base-200 rounded-lg shadow-lg'>
            <h2 className="card-title text-3xl font-bold">Zugriff benötigt</h2>
            <p className="text-center mt-2">Gib bitte das Passwort ein, welches du von deinem Hauptordner bekommen hast.</p>
            <input
                type="password"
                placeholder="Passwort eingeben"
                className="input input-bordered w-full max-w-xs mt-6 text-center border"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                // CORRECTED: Replaced 'onKeyPress' with 'onKeyDown'
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleLogin();
                  }
                }}
            />
            {error && <p className="text-error text-sm mt-2">{error}</p>}
            <div className="card-actions justify-end mt-6">
              <button className="btn btn-accent" onClick={handleLogin}>Anmelden</button>
            </div>
          </div>
        </div>
        </body>
        </html>
    );
  }

  return (
      <html lang="de" className='bg-base-200'>
      <body
          className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
      <Header/>
      {children}
      </body>
 
      </html>
  );
}
