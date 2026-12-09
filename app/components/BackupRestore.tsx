"use client";

import React, { useState, useEffect } from "react";
import { doc, getDoc, getDocs, setDoc, writeBatch } from "firebase/firestore";
import { db } from "@/app/lib/firebase";
import {
  mitarbeiterCollection,
  positionCollection,
  settingsDoc,
  teamCollection,
} from "@/app/lib/firestorePaths";
import { useTenant } from "@/app/lib/TenantProvider";
import { useData } from "@/app/lib/DataProvider";
import { useI18n } from "@/app/lib/i18n";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type DocData = Record<string, any>;

interface BackupData {
  mitarbeiter: DocData[];
  position: DocData[];
  team: DocData[];
  settings: DocData | null;
}

type StatusType = "idle" | "loading" | "success" | "error" | "info";

interface Status {
  type: StatusType;
  message: string;
}

const IDLE_STATUS: Status = { type: "idle", message: "" };

const BackupRestore: React.FC = () => {
  const { tenantId } = useTenant();
  const { settings } = useData();
  const { t } = useI18n();
  const [backupStatus, setBackupStatus] = useState<Status>(IDLE_STATUS);
  const [restoreStatus, setRestoreStatus] = useState<Status>(IDLE_STATUS);
  const [restoreFile, setRestoreFile] = useState<File | null>(null);
  const [isRestoring, setIsRestoring] = useState(false);

  const appName = settings?.appName || "Schichtplan";

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isRestoring || backupStatus.type === "loading") {
        e.preventDefault();
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isRestoring, backupStatus.type]);

  const handleBackup = async () => {
    setBackupStatus({
      type: "loading",
      message: t("settings.backup.creating"),
    });
    try {
      if (!tenantId) throw new Error("Kein Tenant ausgewählt.");
      const columns = {
        mitarbeiter: mitarbeiterCollection(tenantId),
        position: positionCollection(tenantId),
        team: teamCollection(tenantId),
      };
      const backupData: BackupData = {
        mitarbeiter: [],
        position: [],
        team: [],
        settings: null,
      };

      for (const colName of ["mitarbeiter", "position", "team"] as const) {
        const snapshot = await getDocs(columns[colName]);
        backupData[colName] = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));
      }

      const settingsSnapshot = await getDoc(settingsDoc(tenantId));
      if (settingsSnapshot.exists()) {
        backupData.settings = {
          id: settingsSnapshot.id,
          ...settingsSnapshot.data(),
        };
      }

      const now = new Date();
      const dateStr = now.toISOString().slice(0, 10);
      const timeStr = now.toTimeString().slice(0, 5).replace(":", "-");
      const filename = `${appName}_${dateStr}_${timeStr}.json`;

      const blob = new Blob([JSON.stringify(backupData, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setBackupStatus({
        type: "success",
        message: t("settings.backup.success", { filename }),
      });
    } catch (error) {
      console.error("Fehler beim Backup:", error);
      setBackupStatus({
        type: "error",
        message: t("settings.backup.error") + (error as Error).message,
      });
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setRestoreFile(file);
    setRestoreStatus(IDLE_STATUS);
  };

  const handleRestore = async () => {
    if (!restoreFile) {
      setRestoreStatus({
        type: "info",
        message: t("settings.backup.selectFile"),
      });
      return;
    }

    const confirmed = window.confirm(t("settings.backup.restoreWarning"));
    if (!confirmed) return;

    setIsRestoring(true);
    setRestoreStatus({
      type: "loading",
      message: t("settings.backup.restoring"),
    });

    try {
      if (!tenantId) throw new Error("Kein Tenant ausgewählt.");
      const text = await restoreFile.text();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const data: Record<string, any> = JSON.parse(text);

      if (!data.mitarbeiter || !data.position || !data.team) {
        throw new Error(t("settings.backup.invalidFile"));
      }

      const columns = {
        mitarbeiter: mitarbeiterCollection(tenantId),
        position: positionCollection(tenantId),
        team: teamCollection(tenantId),
      };

      for (const colName of ["mitarbeiter", "position", "team"] as const) {
        const colRef = columns[colName];
        const existing = await getDocs(colRef);

        const batch = writeBatch(db);
        for (const snap of existing.docs) {
          batch.delete(snap.ref);
        }
        for (const item of data[colName]) {
          const { id, ...rest } = item;
          batch.set(doc(colRef, id), rest);
        }
        await batch.commit();
      }

      if (data.settings) {
        const { id: _id, ...settingsData } = data.settings;
        await setDoc(settingsDoc(tenantId), settingsData);
      }

      setRestoreStatus({
        type: "success",
        message: t("settings.backup.restoreSuccess", {
          mitarbeiter: data.mitarbeiter.length,
          positionen: data.position.length,
          teams: data.team.length,
          settingsCount: data.settings ? "1" : "0",
        }),
      });
      setRestoreFile(null);
    } catch (error) {
      console.error("Fehler bei der Wiederherstellung:", error);
      setRestoreStatus({
        type: "error",
        message: t("settings.backup.restoreError") + (error as Error).message,
      });
    } finally {
      setIsRestoring(false);
    }
  };

  const backupStatusColor: Record<StatusType, string> = {
    idle: "",
    loading: "",
    success: "text-success",
    error: "text-error",
    info: "text-info",
  };

  const restoreStatusColor: Record<StatusType, string> = {
    idle: "",
    loading: "",
    success: "text-success",
    error: "text-error",
    info: "text-info",
  };

  return (
    <>
      <div className="card">
        <div className="card-header">
          <h5 className="card-title">{t("settings.backup.createTitle")}</h5>
        </div>
        <div className="card-body">
          <p>{t("settings.backup.createDesc")}</p>
          {backupStatus.type !== "idle" && (
            <p
              className={`mt-2 text-sm ${backupStatusColor[backupStatus.type]}`}
            >
              {backupStatus.message}
            </p>
          )}
        </div>
        <div className="card-footer">
          <button
            className="btn btn-primary w-full"
            onClick={handleBackup}
            disabled={backupStatus.type === "loading"}
          >
            {backupStatus.type === "loading" ? (
              <>
                <span className="loading loading-spinner loading-sm"></span>
                {t("settings.backup.running")}
              </>
            ) : (
              t("settings.backup.createTitle")
            )}
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h5 className="card-title">{t("settings.backup.restoreTitle")}</h5>
        </div>
        <div className="card-body">
          <p>{t("settings.backup.restoreDesc")}</p>
          {restoreStatus.type !== "idle" && (
            <p
              className={`mt-2 text-sm ${restoreStatusColor[restoreStatus.type]}`}
            >
              {restoreStatus.message}
            </p>
          )}
          <input
            type="file"
            accept=".json"
            aria-label={t("settings.backup.fileLabel")}
            className="input w-full"
            onChange={handleFileChange}
          />
        </div>
        <div className="card-footer">
          <button
            className="btn btn-warning w-full"
            onClick={handleRestore}
            disabled={
              !restoreFile || isRestoring || backupStatus.type === "loading"
            }
          >
            {isRestoring ? (
              <>
                <span className="loading loading-spinner loading-sm"></span>
                {t("settings.backup.restoringButton")}
              </>
            ) : (
              t("settings.backup.restoreButton")
            )}
          </button>
        </div>
      </div>
    </>
  );
};

export default BackupRestore;
