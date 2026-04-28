'use client';

import React from 'react';
import LogoutButton from "@/app/lib/LogoutButton";
import Link from "next/link";
import {useEffect, useState} from "react";
import {auth} from "@/app/lib/firebase";
import getAppSettings from "@/app/lib/getAppSettings";
import { usePathname } from 'next/navigation';

export default function Header(){
    const [appName, setAppName] = useState('');
    const [isAdmin, setIsAdmin] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);
    const pathname = usePathname()

    React.useEffect(() => {
        getAppSettings((n) => {
            setAppName(n?.appName || '');
        });
    }, []);

    useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
        setIsAdmin(!!user);
        setIsLoading(false);
    });
    return unsubscribe;
}, []);

    const toggleDrawer = () => {
        setIsDrawerOpen(!isDrawerOpen);
    };

    const closeDrawer = () => {
        setIsDrawerOpen(false);
    };

    const getLinkClasses = (href: string) => {
        const isActive = href === pathname || (href === '/' && pathname === '/');
        return `${isActive ? 'text-primary font-bold' : ''}`;
    };

    const naviLinks = () => {
        if (isLoading) return (
            <div className='navbar-center hidden md:flex'>
                <span className='loading loading-spinner loading-sm'></span>
            </div>
        );

        return (
            <div className='navbar-center flex-row gap-4 hidden md:flex'>
                <Link href='/' className={getLinkClasses('/')}>Einsatzplan</Link>
                <Link href='/uebersicht' className={getLinkClasses('/uebersicht')}>Übersicht</Link>
                {isAdmin && (
                    <Link href='/schichten' className={getLinkClasses('/schichten')}>Positionen</Link>
                )}
                {isAdmin && (
                    <Link href='/mitarbeiter' className={getLinkClasses('/mitarbeiter')}>Mitarbeiter</Link>
                )}
                {isAdmin && (
                    <Link href='/settings' className={getLinkClasses('/settings')}>Einstellungen</Link>
                )}
            </div>
        )
    }

    return (
        <>
            <nav className='navbar rounded-box shadow-base-300/20 shadow-sm'>
                <div className='navbar-start'>
                    <Link className='link text-base-content hover:text-primary text-xl font-bold no-underline' href='#'>
                        {appName}
                    </Link>
                </div>
                {naviLinks()}
                <div className='navbar-end items-center gap-4'>
                    <div className='hidden md:inline-block'>
                        {!isAdmin && (
                            <Link className='text-base-content hover:text-primary' href='login'>Admin Login</Link>
                        )}
                        {isAdmin && (
                            <div >
                                <LogoutButton />
                            </div>
                        )}
                    </div>

                    <div className='dropdown relative inline-flex md:hidden'>
                        <button
                            type='button'
                            className='btn btn-primary'
                            aria-label='Navigation öffnen'
                            aria-expanded={isDrawerOpen}
                            onClick={toggleDrawer}
                        >Navigation öffnen
                        </button>
                    </div>
                </div>
            </nav>

            <div
                id='overlay-end-example'
                className={`fixed top-0 right-0 bottom-0 z-50 w-80 bg-base-100 shadow-lg transform transition-transform duration-300 ease-in-out ${
                    isDrawerOpen ? 'translate-x-0' : 'translate-x-full'
                }`}
                role='dialog'
                aria-modal='true'
            >
                <div className='drawer-header flex items-center justify-between p-4'>
                    <h3 className='drawer-title text-lg font-semibold'>Navigation</h3>
                    <button
                        type='button'
                        className='btn btn-text btn-circle btn-sm absolute end-3 top-3'
                        aria-label='Navigation schließen'
                        onClick={closeDrawer}
                    >X
                    </button>
                </div>
                <div className='p-4 flex flex-col gap-2'>
                    <Link href='/' className={getLinkClasses('/')}
                          onClick={closeDrawer}
                    >
                        Einsatzplan
                    </Link>
                    <Link href='/uebersicht' className={getLinkClasses('/uebersicht')}
                          onClick={closeDrawer}
                    >
                        Übersicht
                    </Link>
                    {isAdmin && (
                        <Link href='/schichten' className={getLinkClasses('/schichten')}
                              onClick={closeDrawer}
                        >
                            Positionen
                        </Link>
                    )}
                    {isAdmin && (
                        <Link href='/mitarbeiter' className={getLinkClasses('/mitarbeiter')}
                              onClick={closeDrawer}
                        >
                            Mitarbeiter
                        </Link>
                    )}
                    {isAdmin && (
                        <Link href='/settings' className={getLinkClasses('/settings')}
                              onClick={closeDrawer}
                        >
                            Einstellungen
                        </Link>
                    )}
                </div>
                <div className='drawer-footer p-4'>
                    {!isAdmin && (
                        <Link className='text-base-content hover:text-primary' href='login'
                              onClick={closeDrawer}
                        >
                            Admin Login
                        </Link>
                    )}
                    {isAdmin && (
                        <LogoutButton />
                    )}
                </div>
            </div>
            {isDrawerOpen && (
                <div
                    className="fixed inset-0 bg-base-300/60 flex items-center justify-center z-40 p-4"
                    onClick={closeDrawer}
                ></div>
            )}
        </>
    );
}