// Zentrale Firestore-Pfade. Alle Collections liegen künftig unter
// tenants/{tenantId}/..., damit mehrere Admins unabhängig voneinander arbeiten.
import { collection, doc } from "firebase/firestore";
import { db } from "@/app/lib/firebase";

export const SETTINGS_DOC_ID = "app_settings";

export const tenantDoc = (tenantId: string) => doc(db, "tenants", tenantId);

export const mitarbeiterCollection = (tenantId: string) =>
  collection(db, "tenants", tenantId, "mitarbeiter");

export const positionCollection = (tenantId: string) =>
  collection(db, "tenants", tenantId, "position");

export const teamCollection = (tenantId: string) =>
  collection(db, "tenants", tenantId, "team");

export const settingsCollection = (tenantId: string) =>
  collection(db, "tenants", tenantId, "settings");

export const settingsDoc = (tenantId: string) =>
  doc(db, "tenants", tenantId, "settings", SETTINGS_DOC_ID);

// Öffentlich lesbar, damit Gäste den Passwort-Hash prüfen können.
// Enthält bewusst KEINEN Klartext.
export const publicCollection = (tenantId: string) =>
  collection(db, "tenants", tenantId, "public");

export const publicAccessDoc = (tenantId: string) =>
  doc(db, "tenants", tenantId, "public", "access");

export const mitarbeiterDoc = (tenantId: string, id: string) =>
  doc(db, "tenants", tenantId, "mitarbeiter", id);

export const positionDoc = (tenantId: string, id: string) =>
  doc(db, "tenants", tenantId, "position", id);

export const teamDoc = (tenantId: string, id: string) =>
  doc(db, "tenants", tenantId, "team", id);

// Globale Collection: verknüpft Firebase-Auth-UID mit Tenant und Rolle.
export const usersCollection = () => collection(db, "users");
export const userDoc = (uid: string) => doc(db, "users", uid);

// Einladungen für neue Admins (invite-only).
export const invitesCollection = () => collection(db, "invites");
export const inviteDoc = (code: string) => doc(db, "invites", code);

// Legacy-Pfade (nur für die einmalige Migration).
export const legacyMitarbeiterCollection = () => collection(db, "mitarbeiter");
export const legacyPositionCollection = () => collection(db, "position");
export const legacyTeamCollection = () => collection(db, "team");
export const legacySettingsCollection = () => collection(db, "settings");
