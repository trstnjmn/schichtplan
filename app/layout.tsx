import React from "react";
import { Noto_Sans, Geist_Mono } from "next/font/google";
import "./globals.css";
import ClientShell from "@/app/components/ClientShell";

import type { Viewport } from "next";

const notoSans = Noto_Sans({
  variable: "--font-noto-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="de"
      data-theme="jworg"
      className="bg-base-200"
      suppressHydrationWarning
    >
      <head>
        {/* Modus vor dem ersten Paint setzen, damit kein helles Aufblitzen entsteht. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var m=localStorage.getItem('theme-mode');var d=m==='dark'||(m!=='light'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.setAttribute('data-mode',d?'dark':'light');}catch(e){document.documentElement.setAttribute('data-mode','light');}`,
          }}
        />
      </head>
      <body
        className={`${notoSans.variable} ${geistMono.variable} antialiased`}
      >
        <ClientShell>{children}</ClientShell>
      </body>
    </html>
  );
}
