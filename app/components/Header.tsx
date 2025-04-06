'use client';

import LogoutButton from "@/app/lib/LogoutButton";
import Link from "next/link";

export default function Header(){

    return (
        <div className="h-96 max-md:h-[31.25rem]">
            <nav className="navbar rounded-box shadow-base-300/20 shadow-sm">
                <div className="navbar-start">
                    <a className="link text-base-content link-neutral text-xl font-bold no-underline" href="#">
                        FlyonUI
                    </a>
                </div>
                <div className="navbar-center max-md:hidden">
                    <ul className="menu menu-horizontal gap-2 p-0 text-base rtl:ml-20">
                        <li><Link className="btn btn-text btn-secondary" href="/">Schichtplan</Link></li>
                        <li><Link className="btn btn-text btn-secondary" href="positionen">Positionen</Link></li>
                        <li><Link className="btn btn-text btn-secondary" href="mitarbeiter">Mitarbeiter</Link></li>
                    </ul>
                </div>
                <div className="navbar-end items-center gap-4">
                    <LogoutButton/>
                </div>
            </nav>
        </div>
    )
}