import type { Metadata } from "next";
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

export const metadata: Metadata = {
  title: "Schichtplan",
  description: "OD-Bühne",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="de" className='bg-base-200'>
    <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
    >
    <Header/>
    {children}
    <footer>
        <div className="flex justify-end p-4 bg-base-200">
            <a className="link link-neutral link-animated" href="https://trstn-landing-page.vercel.app/" target="_blank">created by
                Torsten Jamin</a>
        </div>
    </footer>
    </body>
    </html>
  );
}
