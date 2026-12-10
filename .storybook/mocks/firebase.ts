// Storybook-Ersatz für app/lib/firebase.ts: keine Env-Variablen, kein Login.
// Die Mocks sind bewusst minimal; Interaktionen, die Firestore schreiben,
// werden in Stories nicht ausgeführt.

export const db = {} as never;

export const auth = {
  currentUser: null,
  onAuthStateChanged: (callback: (user: unknown) => void) => {
    callback(null);
    return () => undefined;
  },
} as never;
