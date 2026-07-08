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

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type DocData = Record<string, any>;

interface BackupData {
  mitarbeiter: DocData[];
  position: DocData[];
  team: DocData[];
  settings: DocData | null;
}

const BackupRestore: React.FC = () => {
  const { settings } = useData();
  const [backupStatus, setBackupStatus] = useState<string>("");
  const [restoreStatus, setRestoreStatus] = useState<string>("");
  const [restoreFile, setRestoreFile] = useState<File | null>(null);
  const [isRestoring, setIsRestoring] = useState(false);

  const appName = settings?.appName || "Schichtplan";

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isRestoring || backupStatus === "Erstelle Backup...") {
        e.preventDefault();
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isRestoring, backupStatus]);

  const handleBackup = async () => {
    setBackupStatus("Erstelle Backup...");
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

      setBackupStatus(`Backup gespeichert: ${filename}`);
    } catch (error) {
      console.error("Fehler beim Backup:", error);
      setBackupStatus("Fehler beim Backup: " + (error as Error).message);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setRestoreFile(file);
    setRestoreStatus("");
  };

  const handleRestore = async () => {
    if (!restoreFile) {
      setRestoreStatus("Bitte wähle eine Backup-Datei aus.");
      return;
    }

    const confirmed = window.confirm(
      "Achtung! Die Wiederherstellung überschreibt ALLE vorhandenen Daten " +
        "in den Collections 'mitarbeiter', 'position', 'team' und 'settings'.\n\n" +
        "Fortfahren?",
    );
    if (!confirmed) return;

    setIsRestoring(true);
    setRestoreStatus("Stelle Daten wieder her...");

    try {
      const text = await restoreFile.text();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const data: Record<string, any> = JSON.parse(text);

      if (!data.mitarbeiter || !data.position || !data.team) {
        throw new Error(
          "Ungültige Backup-Datei: Erwarte 'mitarbeiter', 'position', 'team'.",
        );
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

      setRestoreStatus(
        `Wiederherstellung abgeschlossen: ${data.mitarbeiter.length} Mitarbeiter, ` +
          `${data.position.length} Positionen, ${data.team.length} Teams, ` +
          `${data.settings ? "1" : "0"} Einstellungen.`,
      );
      setRestoreFile(null);
    } catch (error) {
      console.error("Fehler bei der Wiederherstellung:", error);
      setRestoreStatus("Fehler: " + (error as Error).message);
    } finally {
      setIsRestoring(false);
    }
  };

  return (
    <>
      <div className="card flex flex-col gap-4 p-4 rounded-lg shadow-lg bg-base-100">
        <div className="card-header p-0">
          <h2 className="card-title">Backup erstellen</h2>
        </div>
        <div className="card-body p-0">
          <div className="divider my-0"></div>
          <p>
            Erstelle ein vollständiges Backup aller Daten (Mitarbeiter,
            Positionen, Teams, Einstellungen).
          </p>
          {backupStatus && (
            <p
              className={`mt-2 text-sm ${backupStatus.startsWith("Fehler") ? "text-error" : "text-success"}`}
            >
              {backupStatus}
            </p>
          )}
        </div>
        <div className="card-action flex-col flex gap-2">
          <button
            className="btn btn-primary"
            onClick={handleBackup}
            disabled={backupStatus === "Erstelle Backup..."}
          >
            {backupStatus === "Erstelle Backup..." ? (
              <>
                <span className="loading loading-spinner loading-sm"></span>
                Backup läuft...
              </>
            ) : (
              "Backup erstellen"
            )}
          </button>
        </div>
      </div>

      <div className="card flex flex-col gap-4 p-4 rounded-lg shadow-lg bg-base-100">
        <div className="card-header p-0">
          <h2 className="card-title">Wiederherstellung</h2>
        </div>
        <div className="card-body p-0">
          <div className="divider my-0"></div>
          <p>
            Stelle ein früheres Backup wieder her. Alle aktuellen Daten werden
            überschrieben.
          </p>
          {restoreStatus && (
            <p
              className={`mt-2 text-sm ${restoreStatus.startsWith("Fehler") ? "text-error" : restoreStatus.startsWith("Bitte") ? "text-info" : "text-success"}`}
            >
              {restoreStatus}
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
              !restoreFile ||
              isRestoring ||
              backupStatus === "Erstelle Backup..."
            }
          >
            {isRestoring ? (
              <>
                <span className="loading loading-spinner loading-sm"></span>
                Stelle wieder her...
              </>
            ) : (
              "Wiederherstellen"
            )}
          </button>
        </div>
      </div>
    </>
  );
};

export default BackupRestore;
