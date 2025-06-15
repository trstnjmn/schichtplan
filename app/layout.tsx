'use client'; // This directive is crucial for using client-side React hooks like useState and useEffect

import React, { useState, useEffect } from 'react';
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Header from "@/app/components/Header"; // Assuming this path is correct in your Next.js project

// Your font definitions
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// IMPORTANT: The `metadata` export is NOT allowed in a client component.
// If you need to define metadata for your application, do it in a
// separate `layout.ts` file that is a Server Component, or ensure
// your root `layout.tsx` does not have the `'use client'` directive
// if you want to define metadata directly within it.
/*
export const metadata: Metadata = {
  title: "Schichtplan",
  description: "OD-Bühne",
};
*/

export default function RootLayout({
                                     children,
                                   }: Readonly<{
  children: React.ReactNode;
}>) {
  // State to manage the authentication status
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  // State to store the password entered by the user
  const [password, setPassword] = useState('');
  // State to indicate if the authentication check (e.g., from localStorage) is still loading
  const [loading, setLoading] = useState(true);
  // State for displaying error messages during login
  const [error, setError] = useState('');

  // IMPORTANT: Change this to your desired password!
  // Note: For a production environment, hardcoding passwords client-side is NOT secure.
  // Consider server-side authentication for real security.

  const CORRECT_PASSWORD = 'Matthäus 4:10'; // <--- Bitte hier dein Passwort ändern!

  // Effect to check authentication status from localStorage on component mount
  useEffect(() => {
    // Ensure this code runs only in the browser environment
    if (typeof window !== 'undefined') {
      const storedAuth = localStorage.getItem('isAuthenticated');
      if (storedAuth === 'true') {
        setIsAuthenticated(true);
      }
      setLoading(false); // Authentication check is complete
    }
  }, []); // Empty dependency array ensures this runs only once on mount

  // Function to handle the login attempt
  const handleLogin = () => {
    if (password === CORRECT_PASSWORD) {
      setIsAuthenticated(true);
      setError(''); // Clear any previous error messages
      // Store authentication status in localStorage to persist login
      if (typeof window !== 'undefined') {
        localStorage.setItem('isAuthenticated', 'true');
      }
    } else {
      setError('Falsches Passwort. Bitte versuchen Sie es erneut.');
      setPassword(''); // Clear the password input field on error
    }
  };

  // Render a loading spinner while checking localStorage
  if (loading) {
    return (
        <html lang="de" className='bg-base-200'>
        <body className={`${geistSans.variable} ${geistMono.variable} antialiased flex items-center justify-center min-h-screen`}>
        <span className="loading loading-spinner loading-lg text-primary"></span>
        </body>
        </html>
    );
  }

  // Render the password prompt if the user is not authenticated
  if (!isAuthenticated) {
    return (
        <html lang="de" className='bg-base-200'>
        <body className={`${geistSans.variable} ${geistMono.variable} antialiased flex items-center justify-center min-h-screen`}>
        <div className="card rounded-lg m-8 border">
          <div className="card-body justify-center items-center bg-primary rounded-lg shadow-lg">
            <h2 className="card-title text-white text-3xl font-bold">Zugriff benötigt</h2>
            <p className="text-white text-center mt-2">Bitte das Passwort ein, welches du von deinem Hauptordner bekommen hast.</p>
            <input
                type="password"
                placeholder="Passwort eingeben"
                className="input input-bordered w-full max-w-xs mt-6 text-center border"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                // CORRECTED: Replaced 'onKeyPress' with 'onKeyDown'
                onKeyDown={(e) => { // Allow pressing Enter to submit the password
                  if (e.key === 'Enter') {
                    handleLogin();
                  }
                }}
            />
            {error && <p className="text-error text-sm mt-2">{error}</p>}
            <div className="card-actions justify-end mt-6">
              <button className="btn" onClick={handleLogin}>Anmelden</button>
            </div>
          </div>
        </div>
        </body>
        </html>
    );
  }

  // If authenticated, render the actual application content (your original RootLayout content)
  return (
      <html lang="de" className='bg-base-200'>
      <body
          className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
      <Header/>
      {children}
      <footer>
        <div className="flex justify-end p-4 bg-base-200">
          <a className="link link-neutral link-animated" href="https://trstn-landing-page.vercel.app/" target="_blank" rel="noopener noreferrer">created by Torsten Jamin</a>
        </div>
      </footer>
      </body>
      </html>
  );
}
