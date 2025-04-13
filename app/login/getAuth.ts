import { auth } from "@/app/lib/firebase"; // Behalten Sie diesen Import für Ihre auth-Instanz bei
import { User } from '@firebase/auth'; // Importieren Sie User von @firebase/auth
import { useRouter } from "next/navigation";
import { useState, useEffect } from 'react';

export default function useAuth() {
    const [user, setUser] = useState<User | null>(null);
    const router = useRouter();

    useEffect(() => {
        const unsubscribe = auth.onAuthStateChanged((authUser) => {
            if (authUser) {
                console.log("Benutzer authentifiziert (Client-Seite):", authUser);
                setUser(authUser);
            } else {
                console.log("Benutzer nicht authentifiziert (Client-Seite)");
                setUser(null);
                router.push('/login');
            }
        });

        return () => unsubscribe();
    }, [router]);

    return user;
}