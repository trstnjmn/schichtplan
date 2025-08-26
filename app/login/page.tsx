'use client';

'use client';

import React, {useEffect, useState} from 'react';
import { auth } from "@/app/lib/firebase";
import { signInWithEmailAndPassword, setPersistence, browserLocalPersistence, browserSessionPersistence } from "@firebase/auth";
import { useRouter } from 'next/navigation';

export default function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [rememberMe, setRememberMe] = useState(false);
    const router = useRouter();


    useEffect(() => {
        auth.onAuthStateChanged((user) => {
            if (!user) {
                router.push('/login');
            }
        });

        return;
    }, [router]);

    const handleSignIn = async () => {
        try {
            const persistence = rememberMe ? browserLocalPersistence : browserSessionPersistence;
            await setPersistence(auth, persistence);
            await signInWithEmailAndPassword(auth, email, password);
            router.push('/');
        } catch (error) {
            console.error('Fehler bei der Anmeldung:', error);
            router.push('/');
        }
    };

    return (
        <div className='fixed inset-0 bg-base-300/60 flex items-center justify-center z-50'>
        <div className='lg:w-1/5 md:w-1/3'>
            <div className='card w-full shadow-xl bg-base-100 p-4'>
                <div className='card-header p-0'>
                    <h5 className='card-title'>Anmelden</h5>
                </div>
                <div className='card-body p-0'>
                    <div className="divider my-0"></div>
                    <form className='needs-validation peer flex flex-col gap-4' noValidate>
                        <div>
                            <label className='label-text' htmlFor='userEmail'>Email</label>
                            <input id='userEmail'
                                   type='email'
                                   className='input'
                                   placeholder='example@gmail.com'
                                   aria-label='example@gmail.com'
                                   required={true} value={email}
                                   onChange={(e) => setEmail(e.target.value)}/>
                            <span className='error-message'>Please enter a valid email</span>
                            <span className='success-message'>Looks good!</span>
                        </div>
                        <div>
                            <label className='label-text' htmlFor='userPassword'>Passwort</label>
                            <div className='input'>
                                <input id='userPassword'
                                       type='password'
                                       className='grow'
                                       value={password}
                                       placeholder='Passwort eingeben'
                                       required
                                       onChange={(e) => setPassword(e.target.value)}/>
                                <button type="button"
                                        data-toggle-password='{ "target": "#userPassword" }'
                                        className='my-auto ms-4 block cursor-pointer'>
                                    <span
                                        className="icon-[tabler--eye] text-base-content/80 password-active:block hidden size-4 shrink-0"></span>
                                    <span
                                        className="icon-[tabler--eye-off] text-base-content/80 password-active:hidden block size-4 shrink-0"></span>
                                </button>
                            </div>
                        </div>
                        <div className='flex items-center gap-1'>
                            <input
                                type='checkbox'
                                className='checkbox'
                                id='defaultCheckbox1'
                                checked={rememberMe}
                                onChange={(e) => setRememberMe(e.target.checked)}
                            />
                            <label className='label-text' htmlFor='defaultCheckbox1'>Angemeldet bleiben</label>
                        </div>

                        <div className='mt-4'>
                            <button type='button'
                                    name='submitButton'
                                    className='btn btn-primary'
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
