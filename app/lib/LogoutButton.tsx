'use client';

import { useRouter } from 'next/navigation';
import {auth} from "@/app/lib/firebase";

export default function LogoutButton() {
    const router = useRouter();


    const handleLogout = async () => {
        try {
            await auth.signOut();
            console.log('Benutzer erfolgreich ausgeloggt.');
            router.push('/login');
        } catch (error) {
            console.error('Fehler beim Ausloggen:', error);
        }
    };

    return (
        <div>
                <button className="btn btn-primary" onClick={handleLogout}>Logout</button>
        </div>
    );
}