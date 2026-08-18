"use client";

import React, { useState, useEffect } from "react";
import {
  collection,
  getDocs,
  writeBatch,
  doc,
  setDoc,
} from "firebase/firestore";
import { db } from "@/app/lib/firebase";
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
      const collections = ["mitarbeiter", "position", "team"] as const;
      const backupData: BackupData = {
        mitarbeiter: [],
        position: [],
        team: [],
        settings: null,
      };

      for (const colName of collections) {
        const colRef = collection(db, colName);
        const snapshot = await getDocs(colRef);
        backupData[colName] = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));
      }

      const settingsRef = collection(db, "settings");
      const settingsSnapshot = await getDocs(settingsRef);
      if (!settingsSnapshot.empty) {
        const settingsDoc = settingsSnapshot.docs[0];
        backupData.settings = { id: settingsDoc.id, ...settingsDoc.data() };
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
      const text = await restoreFile.text();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const data: Record<string, any> = JSON.parse(text);

      if (!data.mitarbeiter || !data.position || !data.team) {
        throw new Error(t("settings.backup.invalidFile"));
      }

      const collections = ["mitarbeiter", "position", "team"] as const;

      for (const colName of collections) {
        const colRef = collection(db, colName);
        const existing = await getDocs(colRef);

        const batch = writeBatch(db);
        for (const snap of existing.docs) {
          batch.delete(snap.ref);
        }
        for (const item of data[colName]) {
          const { id, ...rest } = item;
          const docRef = doc(colRef, id);
          batch.set(docRef, rest);
        }
        await batch.commit();
      }

      if (data.settings) {
        const { id, ...settingsData } = data.settings;
        const settingsRef = doc(db, "settings", id);
        await setDoc(settingsRef, settingsData);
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
      <div className="card flex flex-col gap-4 p-4 rounded-lg shadow-lg bg-base-100">
        <div className="card-header p-0">
          <h2 className="card-title">{t("settings.backup.createTitle")}</h2>
        </div>
        <div className="card-body p-0">
          <div className="divider my-0"></div>
          <p>{t("settings.backup.createDesc")}</p>
          {backupStatus.type !== "idle" && (
            <p
              className={`mt-2 text-sm ${backupStatusColor[backupStatus.type]}`}
            >
              {backupStatus.message}
            </p>
          )}
        </div>
        <div className="card-action flex-col flex gap-2">
          <button
            className="btn btn-primary"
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

      <div className="card flex flex-col gap-4 p-4 rounded-lg shadow-lg bg-base-100">
        <div className="card-header p-0">
          <h2 className="card-title">{t("settings.backup.restoreTitle")}</h2>
        </div>
        <div className="card-body p-0">
          <div className="divider my-0"></div>
          <p>{t("settings.backup.restoreDesc")}</p>
          {restoreStatus.type !== "idle" && (
            <p
              className={`mt-2 text-sm ${restoreStatusColor[restoreStatus.type]}`}
            >
              {restoreStatus.message}
            </p>
          )}
        </div>
        <div className="card-action flex-col flex gap-2">
          <div>
            <input
              type="file"
              accept=".json"
              className="input w-full"
              onChange={handleFileChange}
            />
          </div>
          <button
            className="btn btn-warning"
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
