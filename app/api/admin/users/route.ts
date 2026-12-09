import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { adminAuth, adminDb } from "@/app/lib/firebaseAdmin";
import {
  ApiError,
  apiErrorResponse,
  requireSysadmin,
} from "@/app/lib/requireSysadmin";

// firebase-admin benötigt die Node.js-Runtime.
export const runtime = "nodejs";

interface UserRow {
  uid: string;
  email: string;
  name: string | null;
  role: string | null;
  tenantId: string | null;
  tenantName: string | null;
  hasFirestoreDoc: boolean;
  disabled: boolean | null;
  emailVerified: boolean | null;
  creationTime: string | null;
  lastSignInTime: string | null;
}

export async function GET(request: Request) {
  try {
    const callerUid = await requireSysadmin(request);
    const [authUsers, userDocs, tenantDocs] = await Promise.all([
      adminAuth().listUsers(1000),
      adminDb().collection("users").get(),
      adminDb().collection("tenants").get(),
    ]);

    const docs = new Map(userDocs.docs.map((d) => [d.id, d.data()]));
    const tenantNames = new Map(
      tenantDocs.docs.map((d) => [d.id, (d.data().appName as string) || d.id]),
    );
    const authUids = new Set(authUsers.users.map((u) => u.uid));

    const users: UserRow[] = authUsers.users.map((u) => {
      const doc = docs.get(u.uid);
      return {
        uid: u.uid,
        email: u.email || "",
        name: (doc?.name as string) || null,
        role: (doc?.role as string) || null,
        tenantId: (doc?.tenantId as string) || null,
        tenantName: doc?.tenantId
          ? tenantNames.get(doc.tenantId as string) || (doc.tenantId as string)
          : null,
        hasFirestoreDoc: docs.has(u.uid),
        disabled: u.disabled,
        emailVerified: u.emailVerified,
        creationTime: u.metadata.creationTime || null,
        lastSignInTime: u.metadata.lastSignInTime || null,
      };
    });

    // Firestore-Dokumente ohne Auth-Account (z. B. verwaiste Einträge).
    docs.forEach((data, uid) => {
      if (authUids.has(uid)) return;
      users.push({
        uid,
        email: (data.email as string) || "",
        name: (data.name as string) || null,
        role: (data.role as string) || null,
        tenantId: (data.tenantId as string) || null,
        tenantName: data.tenantId
          ? tenantNames.get(data.tenantId as string) ||
            (data.tenantId as string)
          : null,
        hasFirestoreDoc: true,
        disabled: null,
        emailVerified: null,
        creationTime: null,
        lastSignInTime: null,
      });
    });

    users.sort((a, b) => a.email.localeCompare(b.email));
    return NextResponse.json({ users, callerUid });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

const ROLES = ["sysadmin", "admin", "hauptordner", "member"] as const;

export async function PATCH(request: Request) {
  try {
    const callerUid = await requireSysadmin(request);
    const body = (await request.json()) as {
      uid?: unknown;
      role?: unknown;
      name?: unknown;
    };
    if (typeof body?.uid !== "string" || !body.uid) {
      throw new ApiError(400, "Keine UID angegeben.");
    }
    const hasRole = body.role !== undefined;
    const hasName = body.name !== undefined;
    if (!hasRole && !hasName) {
      throw new ApiError(400, "Keine Änderung angegeben.");
    }
    const removeRole = body.role === "";
    const role = typeof body.role === "string" ? body.role : "";
    if (hasRole && !removeRole && !ROLES.includes(role as never)) {
      throw new ApiError(400, "Ungültige Rolle.");
    }
    if (hasName && typeof body.name !== "string") {
      throw new ApiError(400, "Ungültiger Name.");
    }
    if (hasRole && body.uid === callerUid) {
      throw new ApiError(400, "Die eigene Rolle kann nicht geändert werden.");
    }

    const userDoc = adminDb().collection("users").doc(body.uid);
    const snap = await userDoc.get();
    if (!snap.exists) {
      throw new ApiError(404, "Kein Firestore-Benutzerdokument vorhanden.");
    }

    // Den letzten Sysadmin nicht deaktivieren.
    if (hasRole && snap.data()?.role === "sysadmin" && role !== "sysadmin") {
      const sysadmins = await adminDb()
        .collection("users")
        .where("role", "==", "sysadmin")
        .get();
      if (sysadmins.size <= 1) {
        throw new ApiError(
          400,
          "Der letzte Sysadmin darf nicht geändert werden.",
        );
      }
    }

    const update: Record<string, unknown> = {};
    if (hasRole) update.role = removeRole ? FieldValue.delete() : role;
    if (hasName) update.name = (body.name as string).trim().slice(0, 100);
    await userDoc.update(update);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const callerUid = await requireSysadmin(request);
    const body = (await request.json()) as { uid?: unknown };
    const uid = body?.uid;
    if (typeof uid !== "string" || !uid) {
      throw new ApiError(400, "Keine UID angegeben.");
    }
    if (uid === callerUid) {
      throw new ApiError(400, "Das eigene Konto kann nicht gelöscht werden.");
    }

    try {
      await adminAuth().deleteUser(uid);
    } catch (error) {
      if ((error as { code?: string }).code !== "auth/user-not-found") {
        throw error;
      }
    }
    await adminDb().collection("users").doc(uid).delete();

    return NextResponse.json({ ok: true });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
