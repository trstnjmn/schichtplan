import { readFileSync } from "node:fs";
import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";
import { getFirestore, type Firestore } from "firebase-admin/firestore";

let cachedApp: App | null = null;

interface ServiceAccount {
  projectId: string;
  clientEmail: string;
  privateKey: string;
}

function parseServiceAccount(raw: string, source: string): ServiceAccount {
  let text = raw.trim();
  // Sowohl rohes JSON (Vercel) als auch die in .env quotierte Form akzeptieren.
  if (
    (text.startsWith('"') && text.endsWith('"')) ||
    (text.startsWith("'") && text.endsWith("'"))
  ) {
    text = text.slice(1, -1);
  }

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error(`${source} enthält kein gültiges JSON.`);
  }
  const projectId = parsed.project_id || parsed.projectId;
  const clientEmail = parsed.client_email || parsed.clientEmail;
  const privateKey = parsed.private_key || parsed.privateKey;
  if (
    typeof projectId !== "string" ||
    typeof clientEmail !== "string" ||
    typeof privateKey !== "string"
  ) {
    throw new Error(`${source} ist unvollständig.`);
  }
  return {
    projectId,
    clientEmail,
    privateKey: privateKey.replace(/\\n/g, "\n"),
  };
}

/**
 * Serverseitige Firebase-Admin-Initialisierung.
 *
 * Unterstützte Variablen (alle serverseitig, nie NEXT_PUBLIC_):
 *  - FIREBASE_SERVICE_ACCOUNT_BASE64: Base64 des Service-Account-JSON (empfohlen)
 *  - FIREBASE_SERVICE_ACCOUNT_PATH: Pfad zur JSON-Datei (lokal)
 *  - FIREBASE_SERVICE_ACCOUNT: JSON direkt (in .env in einfache Anführungszeichen setzen)
 */
function loadServiceAccount(): ServiceAccount | null {
  const base64 = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64;
  if (base64) {
    return parseServiceAccount(
      Buffer.from(base64, "base64").toString("utf8"),
      "FIREBASE_SERVICE_ACCOUNT_BASE64",
    );
  }

  const filePath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
  if (filePath) {
    try {
      return parseServiceAccount(
        readFileSync(filePath, "utf8"),
        "FIREBASE_SERVICE_ACCOUNT_PATH",
      );
    } catch (error) {
      if (
        (error as Error).message.includes("unvollständig") ||
        (error as Error).message.includes("gültiges JSON")
      ) {
        throw error;
      }
      throw new Error(
        `FIREBASE_SERVICE_ACCOUNT_PATH konnte nicht gelesen werden: ${(error as Error).message}`,
      );
    }
  }

  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (raw) return parseServiceAccount(raw, "FIREBASE_SERVICE_ACCOUNT");
  return null;
}

function getAdminApp(): App {
  if (cachedApp) return cachedApp;
  const existing = getApps();
  if (existing.length > 0) {
    cachedApp = existing[0];
    return cachedApp;
  }

  const serviceAccount = loadServiceAccount();
  if (!serviceAccount) {
    throw new Error(
      "Kein Firebase-Service-Account konfiguriert. FIREBASE_SERVICE_ACCOUNT_BASE64, FIREBASE_SERVICE_ACCOUNT_PATH oder FIREBASE_SERVICE_ACCOUNT setzen (siehe README).",
    );
  }

  cachedApp = initializeApp({
    credential: cert(serviceAccount),
  });
  return cachedApp;
}

export function adminAuth(): Auth {
  return getAuth(getAdminApp());
}

export function adminDb(): Firestore {
  return getFirestore(getAdminApp());
}
