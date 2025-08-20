'use client';

import React from 'react';
import LogoutButton from "@/app/lib/LogoutButton";
import Link from "next/link";
import {useEffect, useState} from "react";
import {auth} from "@/app/lib/firebase";
import getAppSettings from "@/app/lib/getAppSettings";


export default function Header(){
    const [appName, setAppName] = useState('');
    const [user, setUser] = useState(false);
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);

    React.useEffect(() => {
        getAppSettings((n) => {
            setAppName(n?.appName || '');
        });
    }, []);

    useEffect(() => {
        const unsubscribe = auth.onAuthStateChanged((user) => {
            if (user) {
                setUser(true);
            } else {
                setUser(false);
            }
        });
        return () => unsubscribe();
    }, []);

    const toggleDrawer = () => {
        setIsDrawerOpen(!isDrawerOpen);
    };

    const closeDrawer = () => {
        setIsDrawerOpen(false);
    };

    return (
        <>
            <nav className='navbar rounded-box shadow-base-300/20 shadow-sm'>
                <div className='navbar-start'>
                    <Link className='link text-base-content hover:text-primary text-xl font-bold no-underline' href='#'>
                        {appName}
                    </Link>
                </div>
                <div className='navbar-center flex flex-row gap-4 hidden md:flex'>
                    <Link href='/'>Einsatzplan</Link>
                    <Link href='/uebersicht'>Übersicht</Link>
                    <Link href='/schichteinteilung'>Einteilung</Link>
                    <Link href='/zuweisungen'>Zuweisungen</Link>
                    <Link href='/positionen'>Positionen</Link>
                    <Link href='/mitarbeiter'>Mitarbeiter</Link>
                    <Link href='/settings'>Einstellungen</Link>
                </div>
                <div className='navbar-end items-center gap-4'>
                    <div className='hidden md:inline-block'>
                        {!user && (
                            <Link className='text-base-content hover:text-primary' href='login'>Admin Login</Link>
                        )}
                        {user && (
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
                className={`fixed top-0 right-0 bottom-0 z-50 w-80 bg-white shadow-lg transform transition-transform duration-300 ease-in-out ${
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
                <div className='drawer-body p-4'>
                    <nav className='flex flex-col space-y-2'>
                        <Link href='/'>Einsatzplan</Link>
                        <Link href='/uebersicht'>Übersicht</Link>
                        <Link href='/schichteinteilung'>Einteilung</Link>
                        <Link href='/zuweisungen'>Zuweisungen</Link>
                        <Link href='/positionen'>Positionen</Link>
                        <Link href='/mitarbeiter'>Mitarbeiter</Link>
                        <Link href='/settings'>Einstellungen</Link>
                    </nav>
                </div>
                <div className='drawer-footer p-4 border-t'>
                        {!user && (
                            <Link className='text-base-content hover:text-primary' href='login'>Admin Login</Link>
                        )}
                        {user && (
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