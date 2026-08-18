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
import { useI18n } from "@/app/lib/i18n";

export default function Settings() {
  const { t } = useI18n();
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
      t("settings.deleteAllEmployeesConfirm"),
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
        t("common.error") + ": " + (error as Error).message,
      );
    } finally {
      setDeletingMitarbeiter(false);
    }
  };

  const handleDeleteAllAssignments = async () => {
    const confirmation = window.confirm(
      (keepSitzplatzAssignments
        ? t("settings.deleteAllAssignmentsConfirm") +
          "\n" +
          t("settings.keepLongShifts") +
          "\n\n"
        : t("settings.deleteAllAssignmentsConfirm") + "\n") +
        t("settings.deleteAllAssignmentsConfirm") +
        "\n",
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
        setDeleteAssignmentsMessage(t("settings.deleteAllAssignmentsConfirm"));
      } else {
        setDeleteAssignmentsSuccess(true);
        setDeleteAssignmentsMessage(t("settings.deleteAllAssignmentsConfirm"));
      }
    } catch (error) {
      console.error("Fehler beim Löschen aller Zuweisungen:", error);
      setDeleteAssignmentsError(
        t("common.error") + ": " + (error as Error).message,
      );
    } finally {
      setDeletingAssignments(false);
    }
  };

  const handleDeleteAllPositions = async () => {
    const confirmation = window.confirm(
      t("settings.deleteAllPositionsConfirm"),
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
        t("common.error") + ": " + (error as Error).message,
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
              <h2 className="card-title">{t("settings.deleteAllPositions")}</h2>
            </div>
            <div className="card-body p-0">
              <div className="divider my-0"></div>
              <p>{t("settings.deletePositionsWarning")}</p>
              {deletePositionsSuccess && (
                <p className="text-green-500 mt-2">
                  {t("settings.allPositionsDeleted")}
                </p>
              )}
              {deletePositionsError && (
                <p className="text-red-500 mt-2">
                  {t("common.error")}: {deletePositionsError}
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
                  ? t("settings.deletingPositions")
                  : t("settings.deleteAllPositions")}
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
              <h2 className="card-title">
                {t("settings.deleteAllAssignments")}
              </h2>
            </div>
            <div className="card-body p-0">
              <div className="divider my-0"></div>
              <p>{t("settings.deleteAssignmentsWarning")}</p>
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
                  {t("settings.keepLongShifts")}
                </span>
              </div>
              {deleteAssignmentsSuccess && (
                <p className="text-green-500 mt-2">
                  {deleteAssignmentsMessage ||
                    t("settings.allAssignmentsDeleted")}
                </p>
              )}
              {deleteAssignmentsError && (
                <p className="text-red-500 mt-2">
                  {t("common.error")}: {deleteAssignmentsError}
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
                  ? t("settings.deletingAssignments")
                  : t("settings.deleteAllAssignments")}
              </button>
            </div>
          </div>
          <div className="card flex flex-col gap-4 p-4 rounded-lg shadow-lg bg-base-100">
            <div className="card-header p-0">
              <h2 className="card-title">{t("settings.deleteAllEmployees")}</h2>
            </div>
            <div className="card-body p-0">
              <div className="divider my-0"></div>
              <p>{t("settings.deleteEmployeesWarning")}</p>
              {deleteMitarbeiterSuccess && (
                <p className="text-green-500 mt-2">
                  {t("settings.allEmployeesDeleted")}
                </p>
              )}
              {deleteMitarbeiterError && (
                <p className="text-red-500 mt-2">
                  {t("common.error")}: {deleteMitarbeiterError}
                </p>
              )}
              {mitarbeiterListe.length === 0 && (
                <p className="text-gray-500 mt-2">
                  {t("settings.loadingEmployees")}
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
                  ? t("settings.deletingEmployees")
                  : t("settings.deleteAllEmployees")}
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
