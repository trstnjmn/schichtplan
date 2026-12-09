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
import { getDocs, writeBatch } from "firebase/firestore";
import { db } from "@/app/lib/firebase";
import {
  mitarbeiterCollection,
  positionCollection,
} from "@/app/lib/firestorePaths";
import { useTenant } from "@/app/lib/TenantProvider";
import { useData } from "@/app/lib/DataProvider";
import { useI18n } from "@/app/lib/i18n";

export default function Settings() {
  const { t } = useI18n();
  const { tenantId } = useTenant();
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
      if (!tenantId) return;
      const mitarbeiterCollectionRef = mitarbeiterCollection(tenantId);
      const querySnapshot = await getDocs(mitarbeiterCollectionRef);
      const batch = writeBatch(db);
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      let deletedCount = 0;

      querySnapshot.docs.forEach((doc) => {
        batch.delete(doc.ref);
        deletedCount++;
      });

      await batch.commit();

      const positionsSnapshot = await getDocs(positionCollection(tenantId));
      const assignmentsBatch = writeBatch(db);
      positionsSnapshot.docs.forEach((docSnapshot) => {
        assignmentsBatch.update(docSnapshot.ref, { assignments: {} });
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
      if (!tenantId) return;
      const querySnapshot = await getDocs(positionCollection(tenantId));
      const batch = writeBatch(db);
      let skippedCount = 0;

      querySnapshot.docs.forEach((docSnapshot) => {
        const data = docSnapshot.data();
        if (keepSitzplatzAssignments && data.sitzplatz === true) {
          skippedCount++;
          return;
        }
        batch.update(docSnapshot.ref, { assignments: {} });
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
      if (!tenantId) return;
      const querySnapshot = await getDocs(positionCollection(tenantId));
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
      <div className="p-4 bg-base-200 space-y-8">
        <h1 className="sr-only">{t("nav.settings")}</h1>
        <section>
          <h2 className="text-2xl font-bold mb-3">
            {t("settings.sectionGeneral")}
          </h2>
          <AppSettings />
        </section>

        <section>
          <h2 className="text-2xl font-bold mb-3">
            {t("settings.sectionTeams")}
          </h2>
          <TeamsList />
        </section>

        <section>
          <h2 className="text-2xl font-bold mb-3">
            {t("settings.sectionPositions")}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            <ImportPositionsCSVToFirebase />
            <PositionExport positionenListe={positionenListe} />
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">
                  {t("settings.deleteAllPositions")}
                </h3>
              </div>
              <div className="card-body">
                <p className="text-sm text-base-content/70">
                  {t("settings.deletePositionsWarning")}
                </p>
                {deletePositionsSuccess && (
                  <p role="status" className="text-success mt-2">
                    {t("settings.allPositionsDeleted")}
                  </p>
                )}
                {deletePositionsError && (
                  <p role="alert" className="text-error mt-2">
                    {t("common.error")}: {deletePositionsError}
                  </p>
                )}
                <div className="card-action">
                  <button
                    className="btn btn-error w-full"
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
          </div>
        </section>

        <section>
          <h2 className="text-2xl font-bold mb-3">
            {t("settings.sectionEmployees")}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            <ImportCSVToFirebase />
            <MitarbeiterExport mitarbeiterListe={mitarbeiterListe} />
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">
                  {t("settings.deleteAllAssignments")}
                </h3>
              </div>
              <div className="card-body">
                <p className="text-sm text-base-content/70">
                  {t("settings.deleteAssignmentsWarning")}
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
                    {t("settings.keepLongShifts")}
                  </span>
                </div>
                {deleteAssignmentsSuccess && (
                  <p role="status" className="text-success mt-2">
                    {deleteAssignmentsMessage ||
                      t("settings.allAssignmentsDeleted")}
                  </p>
                )}
                {deleteAssignmentsError && (
                  <p role="alert" className="text-error mt-2">
                    {t("common.error")}: {deleteAssignmentsError}
                  </p>
                )}
              </div>
              <div className="card-footer">
                <button
                  className="btn btn-warning w-full"
                  onClick={handleDeleteAllAssignments}
                  disabled={deletingAssignments}
                >
                  {deletingAssignments
                    ? t("settings.deletingAssignments")
                    : t("settings.deleteAllAssignments")}
                </button>
              </div>
            </div>
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">
                  {t("settings.deleteAllEmployees")}
                </h3>
              </div>
              <div className="card-body">
                <p className="text-sm text-base-content/70">
                  {t("settings.deleteEmployeesWarning")}
                </p>
                {deleteMitarbeiterSuccess && (
                  <p role="status" className="text-success mt-2">
                    {t("settings.allEmployeesDeleted")}
                  </p>
                )}
                {deleteMitarbeiterError && (
                  <p role="alert" className="text-error mt-2">
                    {t("common.error")}: {deleteMitarbeiterError}
                  </p>
                )}
                {mitarbeiterListe.length === 0 && (
                  <p className="text-muted mt-2">
                    {t("settings.loadingEmployees")}
                  </p>
                )}
              </div>
              <div className="card-footer">
                <button
                  className="btn btn-error w-full"
                  onClick={handleDeleteAllMitarbeiter}
                  disabled={
                    deletingMitarbeiter || mitarbeiterListe.length === 0
                  }
                >
                  {deletingMitarbeiter
                    ? t("settings.deletingEmployees")
                    : t("settings.deleteAllEmployees")}
                </button>
              </div>
            </div>
          </div>
        </section>

        <section>
          <h2 className="text-2xl font-bold mb-3">
            {t("settings.sectionSecurity")}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            <BackupRestore />
          </div>
        </section>
      </div>
    </AdminGate>
  );
}
