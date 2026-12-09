"use client";

import React, { useState } from "react";
import {
  doc,
  getDocs,
  serverTimestamp,
  setDoc,
  writeBatch,
} from "firebase/firestore";
import { db } from "@/app/lib/firebase";
import {
  legacyMitarbeiterCollection,
  legacyPositionCollection,
  legacySettingsCollection,
  legacyTeamCollection,
  mitarbeiterCollection,
  positionCollection,
  publicAccessDoc,
  settingsDoc,
  teamCollection,
} from "@/app/lib/firestorePaths";
import { sha256Hex } from "@/app/lib/password";
import { useTenant } from "@/app/lib/TenantProvider";
import { useI18n } from "@/app/lib/i18n";

export default function MigrationPage() {
  const { t } = useI18n();
  const { tenantId: ownTenant, isSysAdmin, isAdmin } = useTenant();
  const [target, setTarget] = useState(ownTenant || "");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");

  const canMigrate = isSysAdmin || isAdmin;

  const handleMigrate = async () => {
    if (!target.trim()) return;
    setBusy(true);
    setResult("");
    try {
      const tid = target.trim();
      const [mitarbeiter, positionen, teams, settings] = await Promise.all([
        getDocs(legacyMitarbeiterCollection()),
        getDocs(legacyPositionCollection()),
        getDocs(legacyTeamCollection()),
        getDocs(legacySettingsCollection()),
      ]);

      const batch = writeBatch(db);
      mitarbeiter.docs.forEach((docSnap) =>
        batch.set(doc(mitarbeiterCollection(tid), docSnap.id), docSnap.data()),
      );
      positionen.docs.forEach((docSnap) =>
        batch.set(doc(positionCollection(tid), docSnap.id), docSnap.data()),
      );
      teams.docs.forEach((docSnap) =>
        batch.set(doc(teamCollection(tid), docSnap.id), docSnap.data()),
      );
      await batch.commit();

      const legacySettings = settings.docs[0]?.data();
      if (legacySettings) {
        const { appPassword, appPasswordHash, ...rest } = legacySettings;
        const passwordHash = appPasswordHash
          ? String(appPasswordHash)
          : appPassword
            ? await sha256Hex(String(appPassword))
            : "";
        await setDoc(settingsDoc(tid), {
          ...rest,
          appPassword: appPassword || "",
          appPasswordHash: passwordHash,
          migratedAt: serverTimestamp(),
        });
        await setDoc(publicAccessDoc(tid), { appPasswordHash: passwordHash });
      }

      setResult(
        t("migration.done", {
          mitarbeiter: mitarbeiter.size,
          positionen: positionen.size,
          teams: teams.size,
        }),
      );
    } catch (error) {
      console.error("Migration fehlgeschlagen:", error);
      setResult(t("common.error"));
    } finally {
      setBusy(false);
    }
  };

  if (!canMigrate) {
    return <div className="p-4">{t("common.error")}</div>;
  }

  return (
    <div className="p-4 max-w-2xl space-y-4">
      <h1 className="text-2xl font-bold">{t("migration.title")}</h1>
      <p className="text-base-content/70">{t("migration.desc")}</p>
      <input
        className="input input-bordered w-full"
        aria-label={t("sysadmin.tenant")}
        placeholder={t("sysadmin.tenant")}
        value={target}
        onChange={(e) => setTarget(e.target.value)}
      />
      <button
        className="btn btn-primary"
        onClick={handleMigrate}
        disabled={busy || !target.trim()}
      >
        {t("migration.start")}
      </button>
      {result && <p className="text-info">{result}</p>}
    </div>
  );
}
