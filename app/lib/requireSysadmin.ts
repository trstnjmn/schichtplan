import { adminAuth, adminDb } from "@/app/lib/firebaseAdmin";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Prüft serverseitig den Firebase-ID-Token und die Sysadmin-Rolle. */
export async function requireSysadmin(request: Request): Promise<string> {
  const header = request.headers.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) throw new ApiError(401, "Kein Token vorhanden.");

  let decoded;
  try {
    decoded = await adminAuth().verifyIdToken(token);
  } catch {
    throw new ApiError(401, "Ungültiger oder abgelaufener Token.");
  }

  const snap = await adminDb().collection("users").doc(decoded.uid).get();
  if (snap.data()?.role !== "sysadmin") {
    throw new ApiError(403, "Keine Sysadmin-Berechtigung.");
  }
  return decoded.uid;
}

export function apiErrorResponse(error: unknown): Response {
  if (error instanceof ApiError) {
    return Response.json({ error: error.message }, { status: error.status });
  }
  // Konfigurationsfehler dürfen im Panel sichtbar sein.
  if (
    error instanceof Error &&
    error.message.includes("FIREBASE_SERVICE_ACCOUNT")
  ) {
    return Response.json({ error: error.message }, { status: 500 });
  }
  console.error("Admin-API-Fehler:", error);
  // Alle Aufrufer sind hier bereits als Sysadmin verifiziert, daher ist die
  // konkrete Meldung für die Fehlersuche unbedenklich.
  return Response.json(
    {
      error: error instanceof Error ? error.message : "Interner Serverfehler.",
    },
    { status: 500 },
  );
}
