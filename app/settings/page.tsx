"use client";

import React, { useState } from "react";
import AdminGate from "@/app/components/AdminGate";
import TeamsList from "@/app/settings/TeamsList";
import AppSettings from "@/app/settings/AppSettings";
import BackupRestore from "@/app/components/BackupRestore";
import ImportCSVToFirebase from "@/app/components/ImportCSVToFirebase";
import MitarbeiterExport from "@/app/components/MitarbeiterExport";
import ImportPositionsCSVToFirebase from "@/app/components/ImportPositionsCSVToFirebase";
import PositionExport from "@/app/components/PositionExport";
import { collection, getDocs, writeBatch, doc } from "firebase/firestore";
import { db } from "@/app/lib/firebase";
import { useData } from "@/app/lib/DataProvider";

export default function Settings() {
  const { mitarbeiterListe, positionenListe } = useData();
  const [deletingMitarbeiter, setDeletingMitarbeiter] = useState(false);
  const [deleteMitarbeiterError, setDeleteMitarbeiterError] = useState<
    string | null
  >(null);
  const [deleteMitarbeiterSuccess, setDeleteMitarbeiterSuccess] =
    useState(false);

  const [keepSitzplatzAssignments, setKeepSitzplatzAssignments] =
    useState(false);
  const [deletingAssignments, setDeletingAssignments] = useState(false);
  const [deleteAssignmentsError, setDeleteAssignmentsError] = useState<
    string | null
  >(null);
  const [deleteAssignmentsSuccess, setDeleteAssignmentsSuccess] =
    useState(false);
  const [deleteAssignmentsMessage, setDeleteAssignmentsMessage] = useState<
    string | null
  >(null);

  const [deletingPositions, setDeletingPositions] = useState(false);
  const [deletePositionsError, setDeletePositionsError] = useState<
    string | null
  >(null);
  const [deletePositionsSuccess, setDeletePositionsSuccess] = useState(false);

  const handleDeleteAllMitarbeiter = async () => {
    const confirmation = window.confirm(
      "Bist du sicher, dass du ALLE Mitarbeiter unwiderruflich löschen möchten?\n" +
        "Diese Aktion kann NICHT rückgängig gemacht werden!",
    );

    if (!confirmation) {
      return;
    }

    setDeletingMitarbeiter(true);
    setDeleteMitarbeiterError(null);
    setDeleteMitarbeiterSuccess(false);

    try {
      const mitarbeiterCollectionRef = collection(db, "mitarbeiter");
      const querySnapshot = await getDocs(mitarbeiterCollectionRef);
      const batch = writeBatch(db);
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      let deletedCount = 0;

      querySnapshot.docs.forEach((doc) => {
        batch.delete(doc.ref);
        deletedCount++;
      });

      await batch.commit();

      const positionsRef = collection(db, "position");
      const positionsSnapshot = await getDocs(positionsRef);
      const assignmentsBatch = writeBatch(db);
      positionsSnapshot.docs.forEach((docSnapshot) => {
        const positionRef = doc(db, "position", docSnapshot.id);
        assignmentsBatch.update(positionRef, { assignments: {} });
      });
      await assignmentsBatch.commit();

      setDeleteMitarbeiterSuccess(true);
    } catch (error) {
      console.error("Fehler beim Löschen aller Mitarbeiter:", error);
      setDeleteMitarbeiterError(
        "Fehler beim Löschen der Mitarbeiter: " + (error as Error).message,
      );
    } finally {
      setDeletingMitarbeiter(false);
    }
  };

  const handleDeleteAllAssignments = async () => {
    const confirmation = window.confirm(
      (keepSitzplatzAssignments
        ? "Bist du sicher, dass du ALLE Zuweisungen löschen möchtest?\nDauerpositionen behalten ihre Zuweisungen.\n\n"
        : "Bist du sicher, dass du ALLE Zuweisungen unwiderruflich löschen möchtest?\n") +
        "Dies entfernt nur die Zuweisungen, nicht die Positionen oder Mitarbeiter selbst.",
    );

    if (!confirmation) {
      return;
    }

    setDeletingAssignments(true);
    setDeleteAssignmentsError(null);
    setDeleteAssignmentsMessage(null);
    setDeleteAssignmentsSuccess(false);

    try {
      const positionsCollectionRef = collection(db, "position");
      const querySnapshot = await getDocs(positionsCollectionRef);
      const batch = writeBatch(db);
      let skippedCount = 0;

      querySnapshot.docs.forEach((docSnapshot) => {
        const data = docSnapshot.data();
        if (keepSitzplatzAssignments && data.sitzplatz === true) {
          skippedCount++;
          return;
        }
        const positionRef = doc(db, "position", docSnapshot.id);
        batch.update(positionRef, { assignments: {} });
      });

      await batch.commit();

      if (skippedCount > 0) {
        setDeleteAssignmentsSuccess(true);
        setDeleteAssignmentsMessage(
          `${skippedCount} Dauerposition-Zuweisung(en) wurden behalten.`,
        );
      } else {
        setDeleteAssignmentsSuccess(true);
        setDeleteAssignmentsMessage("Alle Zuweisungen erfolgreich gelöscht!");
      }
    } catch (error) {
      console.error("Fehler beim Löschen aller Zuweisungen:", error);
      setDeleteAssignmentsError(
        "Fehler beim Löschen der Zuweisungen: " + (error as Error).message,
      );
    } finally {
      setDeletingAssignments(false);
    }
  };

  const handleDeleteAllPositions = async () => {
    const confirmation = window.confirm(
      "Bist du sicher, dass du ALLE Positionen unwiderruflich löschen möchten?\n" +
        "Diese Aktion kann NICHT rückgängig gemacht werden!",
    );

    if (!confirmation) {
      return;
    }

    setDeletingPositions(true);
    setDeletePositionsError(null);
    setDeletePositionsSuccess(false);

    try {
      const positionsCollectionRef = collection(db, "position");
      const querySnapshot = await getDocs(positionsCollectionRef);
      const batch = writeBatch(db);

      querySnapshot.docs.forEach((doc) => {
        batch.delete(doc.ref);
      });

      await batch.commit();
      setDeletePositionsSuccess(true);
    } catch (error) {
      console.error("Fehler beim Löschen aller Positionen:", error);
      setDeletePositionsError(
        "Fehler beim Löschen der Positionen: " + (error as Error).message,
      );
    } finally {
      setDeletingPositions(false);
    }
  };

  return (
    <AdminGate>
      <div className="p-4 bg-base-200">
        <AppSettings />
        <div className="divider my-4"></div>
        <TeamsList />
        <div className="divider my-4"></div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="card flex flex-col gap-4 p-4 rounded-lg shadow-lg bg-base-100">
            <ImportPositionsCSVToFirebase />
          </div>
          <div className="card flex flex-col gap-4 p-4 rounded-lg shadow-lg bg-base-100">
            <PositionExport positionenListe={positionenListe} />
          </div>

          <div className="card flex flex-col gap-4 p-4 rounded-lg shadow-lg bg-base-100">
            <div className="card-header p-0">
              <h2 className="card-title">Alle Positionen löschen</h2>
            </div>
            <div className="card-body p-0">
              <div className="divider my-0"></div>
              <p>
                WARNUNG: Diese Aktion löscht unwiderruflich alle Positionsdaten
                aus der Datenbank. Stelle sicher, dass du ein Backup hast (z.B.
                durch den Export oben)!
              </p>
              {deletePositionsSuccess && (
                <p className="text-green-500 mt-2">
                  Alle Positionen erfolgreich gelöscht!
                </p>
              )}
              {deletePositionsError && (
                <p className="text-red-500 mt-2">
                  Fehler: {deletePositionsError}
                </p>
              )}
            </div>
            <div className="card-action flex-col flex gap-2">
              <button
                className="btn btn-error"
                onClick={handleDeleteAllPositions}
                disabled={deletingPositions}
              >
                {deletingPositions
                  ? "Lösche Positionen..."
                  : "Alle Positionen löschen"}
              </button>
            </div>
          </div>
        </div>
        <div className="divider my-4"></div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-4">
          <div className="card flex flex-col gap-4 p-4 rounded-lg shadow-lg bg-base-100">
            <ImportCSVToFirebase />
          </div>
          <div className="card flex flex-col gap-4 p-4 rounded-lg shadow-lg bg-base-100">
            <MitarbeiterExport mitarbeiterListe={mitarbeiterListe} />
          </div>
          <div className="card flex flex-col gap-4 p-4 rounded-lg shadow-lg bg-base-100">
            <div className="card-header p-0">
              <h2 className="card-title">Alle Zuweisungen löschen</h2>
            </div>
            <div className="card-body p-0">
              <div className="divider my-0"></div>
              <p>
                WARNUNG: Diese Aktion löscht unwiderruflich alle
                Mitarbeiter-Zuweisungen zu Positionen. Die Positionen und
                Mitarbeiter selbst bleiben erhalten.
              </p>
              <div className="flex flex-row items-center gap-1">
                <input
                  type="checkbox"
                  className="checkbox checkbox-primary bg-base-100"
                  checked={keepSitzplatzAssignments}
                  onChange={(e) =>
                    setKeepSitzplatzAssignments(e.target.checked)
                  }
                />
                <span className="label-text">
                  Dauerpositionen behalten ihre Zuweisungen
                </span>
              </div>
              {deleteAssignmentsSuccess && (
                <p className="text-green-500 mt-2">
                  {deleteAssignmentsMessage ||
                    "Alle Zuweisungen erfolgreich gelöscht!"}
                </p>
              )}
              {deleteAssignmentsError && (
                <p className="text-red-500 mt-2">
                  Fehler: {deleteAssignmentsError}
                </p>
              )}
            </div>
            <div className="card-action flex-col flex gap-2">
              <button
                className="btn btn-warning"
                onClick={handleDeleteAllAssignments}
                disabled={deletingAssignments}
              >
                {deletingAssignments
                  ? "Lösche Zuweisungen..."
                  : "Alle Zuweisungen löschen"}
              </button>
            </div>
          </div>
          <div className="card flex flex-col gap-4 p-4 rounded-lg shadow-lg bg-base-100">
            <div className="card-header p-0">
              <h2 className="card-title">Alle Mitarbeiter löschen</h2>
            </div>
            <div className="card-body p-0">
              <div className="divider my-0"></div>
              <p>
                WARNUNG: Diese Aktion löscht unwiderruflich alle
                Mitarbeiterdaten aus der Datenbank. Stelle sicher, dass du ein
                Backup hast (z.B. durch den Export oben)!
              </p>
              {deleteMitarbeiterSuccess && (
                <p className="text-green-500 mt-2">
                  Alle Mitarbeiter erfolgreich gelöscht!
                </p>
              )}
              {deleteMitarbeiterError && (
                <p className="text-red-500 mt-2">
                  Fehler: {deleteMitarbeiterError}
                </p>
              )}
              {mitarbeiterListe.length === 0 && (
                <p className="text-gray-500 mt-2">
                  Lade Mitarbeiter für den Löschvorgang...
                </p>
              )}
            </div>
            <div className="card-action flex-col flex gap-2">
              <button
                className="btn btn-error"
                onClick={handleDeleteAllMitarbeiter}
                disabled={deletingMitarbeiter || mitarbeiterListe.length === 0}
              >
                {deletingMitarbeiter
                  ? "Lösche Mitarbeiter..."
                  : "Alle Mitarbeiter löschen"}
              </button>
            </div>
          </div>
        </div>
        <div className="divider my-4"></div>
        <div className="grid grid-cols-1 xl:grid-cols-4 gap-4 mb-4">
          <BackupRestore />
        </div>
      </div>
    </AdminGate>
  );
}
