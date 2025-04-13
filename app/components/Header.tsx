'use client';

import LogoutButton from "@/app/lib/LogoutButton";
import Link from "next/link";
import { usePathname } from 'next/navigation';

export default function Header(){
    const pathname = usePathname();

    return (
        <div className="">
            <nav className="navbar rounded-box shadow-base-300/20 shadow-sm">
                <div className="navbar-start">
                    <a className="link text-base-content link-neutral text-xl font-bold no-underline" href="#">
                        Schichtplan OD-Bühne
                    </a>
                </div>
                <div className="navbar-center ">

                </div>
                <div className="navbar-end items-center gap-4">
                    <ul className="menu menu-horizontal gap-2 p-0 text-base rtl:ml-20 flex flex-col md:flex-row">
                        <li><Link
                            className={`btn btn-text btn-secondary ${pathname === '/einsatzplan' ? 'btn-active' : ''}`}
                            href="einsatzplan">Einsatzplan</Link></li>
                        <li><Link
                            className={`btn btn-text btn-secondary ${pathname === '/dashboard' ? 'btn-active' : ''}`}
                            href="dashboard">Dashboard</Link></li>
                        <li><Link
                            className={`btn btn-text btn-secondary ${pathname === '/schichteinteilung' ? 'btn-active' : ''}`}
                            href="schichteinteilung">Schichteinteilung</Link></li>
                        <li><Link
                            className={`btn btn-text btn-secondary ${pathname === '/position' ? 'btn-active' : ''}`}
                            href="position">Positionen</Link></li>
                        <li><Link
                            className={`btn btn-text btn-secondary ${pathname === '/mitarbeiter' ? 'btn-active' : ''}`}
                            href="mitarbeiter">Mitarbeiter</Link></li>
                    </ul>
                    <LogoutButton/>
                </div>
            </nav>
        </div>
    )
}