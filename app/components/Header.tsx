'use client';

import LogoutButton from "@/app/lib/LogoutButton";
import Link from "next/link";
import { useRouter, usePathname } from 'next/navigation'; // Import usePathname
import {useEffect, useState} from "react";
import {auth} from "@/app/lib/firebase";

interface NavItem {
    label: string;
    href: string;
}

export default function Header(){
    const router = useRouter();
    const pathname = usePathname(); // Use usePathname to get the current path
    const [user, setUser] = useState(false);
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);

    const navigationItems: NavItem[] = [
        { label: 'Einsatzplan', href: '/' },
        { label: 'Übersicht', href: '/uebersicht' },
        ...(user ? [
            { label: 'Schichteinteilung', href: '/schichteinteilung' },
            { label: 'Positionen', href: '/positionen' },
            { label: 'Mitarbeiter', href: '/mitarbeiter' },
            { label: 'Teams', href: '/teams' },
        ] : []),
    ];

    useEffect(() => {
        const unsubscribe = auth.onAuthStateChanged((user) => {
            if (user) {
                setUser(true);
            } else {
                setUser(false);
            }
        });
        return () => unsubscribe();
    }, [router]); // router is not strictly needed here for the auth listener, but it doesn't hurt.

    const toggleDrawer = () => {
        setIsDrawerOpen(!isDrawerOpen);
    };

    const closeDrawer = () => {
        setIsDrawerOpen(false);
    };

    return (
        <div className="">
            <nav className="navbar rounded-box shadow-base-300/20 shadow-sm">
                <div className="navbar-start">
                    <a className="link text-base-content link-neutral text-xl font-bold no-underline" href="#">
                        Schichtplan
                    </a>
                </div>
                <div className="navbar-center flex flex-row gap-4 hidden md:flex">
                    {navigationItems.map((item) => {
                        // Determine if the current item's href matches the current path
                        const isActive = pathname === item.href; // Use pathname here
                        return (
                            <Link key={item.href} href={item.href} onClick={closeDrawer}>
                                    <span className={`block py-2 ${isActive ? 'text-primary font-bold' : 'text-base-content hover:text-primary'}`}>
                                        {item.label}
                                    </span>
                            </Link>
                        );
                    })}

                </div>
                <div className="navbar-end items-center gap-4">
                    <div className="hidden md:inline-block">
                        {!user && (
                            <Link className="btn ptn-primary " href="login">Admin Login</Link>
                        )}
                        {user && (
                            <div className="mt-4">
                                <LogoutButton />
                            </div>
                        )}
                    </div>

                    <div className="dropdown relative inline-flex md:hidden">
                        <button
                            type="button"
                            className="btn btn-primary"
                            aria-label="Menü öffnen"
                            onClick={toggleDrawer}
                        >Navigation öffnen
                        </button>
                    </div>

                </div>
            </nav>

            {/* Drawer-Komponente */}
            <div
                id="overlay-end-example"
                className={`fixed top-0 right-0 bottom-0 z-50 w-80 bg-white shadow-lg transform transition-transform duration-300 ease-in-out ${
                    isDrawerOpen ? 'translate-x-0' : 'translate-x-full'
                }`}
                role="dialog"
                aria-modal="true"
            >
                <div className="drawer-header flex items-center justify-between p-4">
                    <h3 className="drawer-title text-lg font-semibold">Navigation</h3>
                    <button
                        type="button"
                        className="btn btn-text btn-circle btn-sm absolute end-3 top-3"
                        aria-label="Close"
                        onClick={closeDrawer}
                    >X
                    </button>
                </div>
                <div className="drawer-body p-4">
                    <nav className="space-y-2">
                        {navigationItems.map((item) => {
                            // Determine if the current item's href matches the current path
                            const isActive = pathname === item.href; // Use pathname here
                            return (
                                <Link key={item.href} href={item.href} onClick={closeDrawer}>
                                    <span className={`block py-2 ${isActive ? 'text-primary font-bold' : 'text-base-content hover:text-primary'}`}>
                                        {item.label}
                                    </span>
                                </Link>
                            );
                        })}
                    </nav>
                </div>
                {/* Optionaler Footer */}
                <div className="drawer-footer p-4 border-t">
                    {!user && (
                        <Link className="btn ptn-primary" href="login">Admin Login</Link>
                    )}
                    {user && (
                        <div className="mt-4">
                            <LogoutButton />
                        </div>
                    )}
                </div>
            </div>
            {/* Overlay für den Drawer */}
            {isDrawerOpen && (
                <div
                    className="fixed inset-0 z-40 bg-black/50"
                    onClick={closeDrawer}
                ></div>
            )}
        </div>
    );
}