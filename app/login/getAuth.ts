import { auth } from "@/app/lib/firebase";
import { User } from '@firebase/auth';
import { useRouter } from "next/navigation";
import { useState, useEffect } from 'react';

export default function useAuth() {
    const [user, setUser] = useState<User | null>(null);
    const router = useRouter();

    useEffect(() => {
        auth.onAuthStateChanged((authUser) => {
            if (authUser) {
                setUser(authUser);
            } else {
                setUser(null);
                router.push('/login');
            }
        });

        return;
    }, [router]);

    return user;
}