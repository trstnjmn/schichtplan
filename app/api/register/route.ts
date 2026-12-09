import { NextResponse } from "next/server";
import { adminAuth, adminDb } from "@/app/lib/firebaseAdmin";
import { defaultAppSettings } from "@/app/lib/defaultSettings";

export const runtime = "nodejs";

const ROLES = ["sysadmin", "admin", "hauptordner", "member"] as const;
const SETTINGS_DOC_ID = "app_settings";

class RegisterError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

const normalizeEmail = (value: string) => value.trim().toLowerCase();

/**
 * Registrierung über einen Einladungscode. Läuft serverseitig mit dem Admin
 * SDK, damit dieselben Firestore-Regeln nicht clientseitig blockieren können.
 */
export async function POST(request: Request) {
  let createdUid: string | null = null;
  try {
    const body = (await request.json()) as {
      code?: unknown;
      email?: unknown;
      name?: unknown;
      password?: unknown;
      idToken?: unknown;
    };
    const code = typeof body.code === "string" ? body.code.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim() : "";
    const name =
      typeof body.name === "string" ? body.name.trim().slice(0, 100) : "";
    if (!code || !email) {
      throw new RegisterError(400, "Code und E-Mail sind erforderlich.");
    }

    const inviteRef = adminDb().collection("invites").doc(code);
    const inviteSnap = await inviteRef.get();
    if (!inviteSnap.exists) {
      throw new RegisterError(404, "Einladung nicht gefunden.");
    }
    const invite = inviteSnap.data()!;
    if (invite.usedBy) {
      throw new RegisterError(400, "Einladung wurde bereits verwendet.");
    }
    if (
      invite.email &&
      normalizeEmail(String(invite.email)) !== normalizeEmail(email)
    ) {
      throw new RegisterError(400, "E-Mail entspricht nicht der Einladung.");
    }
    const role = invite.role || "admin";
    if (!ROLES.includes(role as never)) {
      throw new RegisterError(400, "Ungültige Rolle in der Einladung.");
    }

    let uid: string;
    if (typeof body.idToken === "string" && body.idToken) {
      // Bestehendes Konto: Der Client hat sich angemeldet und sendet den Token.
      let decoded;
      try {
        decoded = await adminAuth().verifyIdToken(body.idToken);
      } catch {
        throw new RegisterError(401, "Ungültiger Anmeldetoken.");
      }
      if (normalizeEmail(decoded.email || "") !== normalizeEmail(email)) {
        throw new RegisterError(
          400,
          "E-Mail stimmt nicht mit dem Konto überein.",
        );
      }
      uid = decoded.uid;
    } else {
      if (typeof body.password !== "string" || body.password.length < 6) {
        throw new RegisterError(
          400,
          "Passwort muss mindestens 6 Zeichen haben.",
        );
      }
      try {
        await adminAuth().getUserByEmail(email);
        throw new RegisterError(
          409,
          "Für diese E-Mail existiert bereits ein Konto. Bitte anmelden und die Einladung erneut öffnen.",
        );
      } catch (error) {
        if (error instanceof RegisterError) throw error;
        if ((error as { code?: string }).code !== "auth/user-not-found") {
          throw error;
        }
      }
      const authUser = await adminAuth().createUser({
        email,
        password: body.password,
      });
      uid = authUser.uid;
      createdUid = uid;
    }

    const now = new Date().toISOString();
    await adminDb()
      .collection("users")
      .doc(uid)
      .set(
        {
          email,
          tenantId: invite.tenantId,
          role,
          name: name || (typeof invite.name === "string" ? invite.name : ""),
          createdAt: now,
        },
        { merge: true },
      );
    await inviteRef.update({ usedBy: uid, usedAt: now });

    const tenantRef = adminDb().collection("tenants").doc(invite.tenantId);
    if (!(await tenantRef.get()).exists) {
      await tenantRef.set({
        appName: invite.tenantId,
        createdBy: uid,
        createdAt: now,
      });
    }
    const settingsRef = tenantRef.collection("settings").doc(SETTINGS_DOC_ID);
    if (!(await settingsRef.get()).exists) {
      await settingsRef.set(defaultAppSettings());
    }
    const publicRef = tenantRef.collection("public").doc("access");
    if (!(await publicRef.get()).exists) {
      await publicRef.set({ appPasswordHash: "" });
    }

    return NextResponse.json({ ok: true, uid, role });
  } catch (error) {
    // Falls nach dem Anlegen des Auth-Kontos etwas schiefgeht, aufräumen.
    if (createdUid) {
      try {
        await adminAuth().deleteUser(createdUid);
      } catch {
        // Rollback fehlgeschlagen – muss manuell bereinigt werden.
      }
    }
    if (error instanceof RegisterError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }
    console.error("Registrierungs-API-Fehler:", error);
    return NextResponse.json(
      { error: "Registrierung fehlgeschlagen." },
      { status: 500 },
    );
  }
}
