import {auth} from "@/app/lib/firebase";
import {useRouter} from "next/navigation";


export default function useAuth() {
    const router = useRouter();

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
}