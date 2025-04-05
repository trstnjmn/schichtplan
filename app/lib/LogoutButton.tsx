'use client';

import { useRouter } from 'next/navigation';
import {auth} from "@/app/lib/firebase";
import {useEffect} from "react";

export default function LogoutButton() {
    const router = useRouter();

    useEffect(() => {
        const unsubscribe = auth.onAuthStateChanged((user) => {
            if (!user) {
                console.log("Benutzer nicht authentifiziert (Client-Seite Home)");
                router.push('/login');
            } else {
                console.log("Benutzer authentifiziert (Client-Seite Home):", user);
            }
        });

        // Cleanup-Funktion, um den Listener zu entfernen, wenn die Komponente unmounted wird
        return () => unsubscribe();
    }, [router]);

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