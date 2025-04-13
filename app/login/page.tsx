'use client';

'use client';

import {useEffect, useState} from 'react';
import { auth } from "@/app/lib/firebase";
import { signInWithEmailAndPassword, setPersistence, browserLocalPersistence, browserSessionPersistence } from "@firebase/auth";
import { useRouter } from 'next/navigation';

export default function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [rememberMe, setRememberMe] = useState(false); // Neuer State für den Checkbox-Wert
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

    const handleSignIn = async () => {
        try {
            const persistence = rememberMe ? browserLocalPersistence : browserSessionPersistence;
            await setPersistence(auth, persistence);
            await signInWithEmailAndPassword(auth, email, password);
            console.log('Benutzer erfolgreich angemeldet!');
            router.push('schichteinteilung');
        } catch (error) {
            console.error('Fehler bei der Anmeldung:', error);
        }
    };

    return (
        <div className="p-4 bg-base-200 flex justify-center items-center">
        <div className="lg:w-1/5 md:w-1/3">
            <div className="bg-base-100 w-full rounded-lg shadow-base-300/20 shadow-sm">
                <h5 className="bg-base-300/10 rounded-t-lg p-4 text-xl font-bold">Anmelden</h5>
                <div className="w-full p-4">
                    <form className="needs-validation peer grid gap-y-4" noValidate>
                        <div className="grid grid-cols-1 gap-6">
                            <div>
                                <label className="label-text" htmlFor="userEmail">Email</label>
                                <input id="userEmail" type="email" className="input" placeholder="john@gmail.com"
                                       aria-label="john@gmail.com" required={true} value={email}
                                       onChange={(e) => setEmail(e.target.value)}/>
                                <span className="error-message">Please enter a valid email</span>
                                <span className="success-message">Looks good!</span>
                            </div>
                            <div>
                                <label className="label-text" htmlFor="userPassword">Passwort</label>
                                <div className="input">
                                    <input id="userPassword" type="password" className="grow" value={password}
                                           placeholder="Enter password" required
                                           onChange={(e) => setPassword(e.target.value)}/>
                                    <button type="button" data-toggle-password='{ "target": "#userPassword" }'
                                            className="my-auto ms-4 block cursor-pointer">
                                        <span
                                            className="icon-[tabler--eye] text-base-content/80 password-active:block hidden size-4 shrink-0"></span>
                                        <span
                                            className="icon-[tabler--eye-off] text-base-content/80 password-active:hidden block size-4 shrink-0"></span>
                                    </button>
                                </div>
                            </div>
                        </div>
                        <div className="flex items-center gap-1">
                            <input
                                type="checkbox"
                                className="checkbox"
                                id="defaultCheckbox1"
                                checked={rememberMe} // Bindet den Checkbox-Zustand
                                onChange={(e) => setRememberMe(e.target.checked)} // Aktualisiert den Zustand bei Änderung
                            />
                            <label className="label-text text-base" htmlFor="defaultCheckbox1">Angemeldet
                                bleiben</label>
                        </div>

                        <div className="mt-4">
                            <button type="button" name="submitButton" className="btn btn-primary"
                                    onClick={handleSignIn}>Anmelden
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
        </div>
    );
};
