// Einweg-Hash für das geteilte Zugangspasswort der Mitarbeiter.
// Der Klartext wird nicht mehr in Firestore gespeichert.
export async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

// Der alte, unsichere Hash diente nur dazu, einen lokalen Login-Cache zu
// invalidieren. Er wird durch den SHA-256-Hash des Firestore-Passworts ersetzt.
export async function matchesPassword(
  input: string,
  storedHash: string | undefined,
): Promise<boolean> {
  if (!storedHash) return true;
  if (!input) return false;
  return (await sha256Hex(input)) === storedHash;
}
