'use client';

import LogoutButton from "@/app/lib/LogoutButton";
import Link from "next/link";

export default function Header(){

    return (
        <div className="">
            <nav className="navbar rounded-box shadow-base-300/20 shadow-sm">
                <div className="navbar-start">
                    <a className="link text-base-content link-neutral text-xl font-bold no-underline" href="#">
                        Schichtplan OD-Bühne
                    </a>
                </div>
                <div className="navbar-center ">
                    <ul className="menu menu-horizontal gap-2 p-0 text-base rtl:ml-20 flex flex-col md:flex-row">
                        <li><Link className="btn btn-text btn-secondary" href="einsatzplan">Einsatzplan</Link></li>
                        <li><Link className="btn btn-text btn-secondary" href="dashboard">Dashboard</Link></li>
                        <li><Link className="btn btn-text btn-secondary" href="schichteinteilung">Schichtplan</Link></li>
                        <li><Link className="btn btn-text btn-secondary" href="position">Positionen</Link></li>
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