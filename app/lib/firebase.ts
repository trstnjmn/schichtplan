// lib/firebase.ts
// Your web app's Firebase configuration
import {getApp, getApps, initializeApp} from "@firebase/app";
import {getAuth} from "@firebase/auth";
import {getFirestore} from "@firebase/firestore";

const firebaseConfig = {
    apiKey: "AIzaSyCwHEGs4p__2rhKXddQZEUXjB7uEtWKxAw",
    authDomain: "schichtplan-kongress.firebaseapp.com",
    databaseURL: "https://schichtplan-kongress-default-rtdb.europe-west1.firebasedatabase.app",
    projectId: "schichtplan-kongress",
    storageBucket: "schichtplan-kongress.firebasestorage.app",
    messagingSenderId: "569846144857",
    appId: "1:569846144857:web:6882c214430c1fcaf3b648",
    measurementId: "G-YTX5FFRE7H"
};

// Initialize Firebase
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);