'use client';

import { useRouter } from 'next/navigation';
import {auth} from "@/app/lib/firebase";

export default function LogoutButton() {
    const router = useRouter();


    const handleLogout = async () => {
        try {
            await auth.signOut();
            router.push('/');
        } catch (error) {
            console.error('Fehler beim Ausloggen:', error);
        }
    };

    return (
            <button className="text-base-content hover:text-primary" onClick={handleLogout}>Logout</button>
    );
}