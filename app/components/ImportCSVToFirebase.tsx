"use client";

import React, { useState, useEffect } from "react";
import { addDoc } from "firebase/firestore";
import { mitarbeiterCollection } from "@/app/lib/firestorePaths";
import { useTenant } from "@/app/lib/TenantProvider";
import { useData } from "@/app/lib/DataProvider";
import { DayWithTimeSlots } from "@/app/lib/types";
import { useI18n } from "@/app/lib/i18n";

interface MitarbeiterCSVRow {
  Vorname?: string;
  Nachname?: string;
  Team?: string;
  extraschicht?: string;
  funk?: string;
  languages?: string;
  Montag_Slots?: string;
  Dienstag_Slots?: string;
  Mittwoch_Slots?: string;
  Donnerstag_Slots?: string;
  Freitag_Slots?: string;
  Samstag_Slots?: string;
  Sonntag_Slots?: string;
  details?: string;
}

const timeSlotTypeMapping: {
  [key: string]: { von: string; bis: string; ganztagig?: boolean };
} = {
  früh: { von: "07:00", bis: "12:00" },
  mittag: { von: "12:00", bis: "17:00" },
  spät: { von: "17:00", bis: "22:00" },
  "open end": { von: "22:00", bis: "00:00" },
  dauer: { von: "00:00", bis: "23:59", ganztagig: true }, // Ganzer Tag
};

const ImportCSVToFirebase = () => {
  const { t } = useI18n();
  const { tenantId } = useTenant();
  const { teams } = useData();
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState<boolean>(false);
  const [uploadSuccess, setUploadSuccess] = useState<boolean>(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files.length > 0) {
      setCsvFile(event.target.files[0]);
      setUploadSuccess(false);
      setUploadError(null);
    }
  };

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (uploading) {
        e.preventDefault();
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [uploading]);

  const handleImport = async () => {
    if (!csvFile) {
      setUploadError(t("settings.import.selectFile"));
      return;
    }

    setUploading(true);
    setUploadSuccess(false);
    setUploadError(null);

    try {
      // PapaParse erst beim tatsächlichen Import laden (~20 KB gzip).
      const { parse } = await import("papaparse");
      const reader = new FileReader();

      reader.onload = async (e) => {
        if (!e.target?.result) {
          console.error("Fehler beim Lesen der Datei: Kein Ergebnis erhalten.");
          setUploadError(t("settings.import.readError"));
          setUploading(false);
          return;
        }
        const tsvData = e.target.result as string;
        const result = parse<MitarbeiterCSVRow>(tsvData, {
          header: true,
          skipEmptyLines: true,
          delimiter: "\t",
        });

        if (result.errors && result.errors.length > 0) {
          console.error("Fehler beim Parsen der TSV-Datei:", result.errors);
          const errorMessages = result.errors
            .map((err) => `${err.message} (Reihe: ${err.row || "N/A"})`)
            .join("; ");
          setUploadError(
            t("settings.import.tsvParseError", { errors: errorMessages }),
          );
          setUploading(false);
          return;
        }

        const data = result.data.filter((row) => row.Vorname || row.Nachname);

        if (data.length === 0) {
          setUploadError(t("settings.import.invalidData"));
          setUploading(false);
          return;
        }

        if (teams.length === 0) {
          console.warn(
            "Keine Teams in der Datenbank vorhanden. Mitarbeiter werden mit dem Teamnamen aus der TSV-Datei importiert, aber es gibt keine entsprechenden Team-Dokumente in Firebase.",
          );
        }

        if (!tenantId) {
          setUploadError(t("common.error"));
          setUploading(false);
          return;
        }
        const mitarbeiterCol = mitarbeiterCollection(tenantId);
        let successfulUploads = 0;
        let failedUploads = 0;

        for (const row of data) {
          const name = `${row.Vorname || ""} ${row.Nachname || ""}`.trim();
          if (!name) {
            console.warn(
              "Zeile übersprungen: Vorname und Nachname fehlen.",
              row,
            );
            failedUploads++;
            continue;
          }

          const verfuegbareSchichten: DayWithTimeSlots[] = [];

          const daySlotColumns: Record<string, string> = {
            Montag_Slots: "Montag",
            Dienstag_Slots: "Dienstag",
            Mittwoch_Slots: "Mittwoch",
            Donnerstag_Slots: "Donnerstag",
            Freitag_Slots: "Freitag",
            Samstag_Slots: "Samstag",
            Sonntag_Slots: "Sonntag",
          };

          for (const csvColName in daySlotColumns) {
            const canonicalDay =
              daySlotColumns[csvColName as keyof typeof daySlotColumns];
            const slotsString = row[csvColName as keyof MitarbeiterCSVRow];

            if (slotsString) {
              const rawSlots = slotsString
                .split(";")
                .map((s) => s.trim())
                .filter((s) => s);
              const dayTimeSlots: { von: string; bis: string }[] = [];
              let isFullDay = false;

              rawSlots.forEach((slot) => {
                if (slot.toLowerCase() === "ganztägig") {
                  isFullDay = true;
                  dayTimeSlots.push({
                    von: timeSlotTypeMapping.dauer.von,
                    bis: timeSlotTypeMapping.dauer.bis,
                  });
                } else {
                  const timeParts = slot.split("-");
                  if (timeParts.length === 2) {
                    dayTimeSlots.push({
                      von: timeParts[0].trim(),
                      bis: timeParts[1].trim(),
                    });
                  } else {
                    console.warn(
                      `Ungültiges Zeitformat "${slot}" in Spalte "${csvColName}" für Mitarbeiter "${name}".`,
                    );
                  }
                }
              });

              if (dayTimeSlots.length > 0) {
                verfuegbareSchichten.push({
                  tag: canonicalDay,
                  timeSlots: dayTimeSlots,
                  ganztagig: isFullDay,
                });
              }
            }
          }

          const mitarbeiterTeamName = row.Team ? row.Team.trim() : "";
          const languages = row.languages
            ? row.languages
                .split(",")
                .map((lang) => lang.trim())
                .filter((lang) => lang)
            : [];

          try {
            await addDoc(mitarbeiterCol, {
              name: name,
              extraschicht: row.extraschicht
                ? row.extraschicht.toLowerCase() === "ja"
                : false,
              funk: row.funk ? row.funk.toLowerCase() === "ja" : false,
              verfuegbareSchichten: verfuegbareSchichten,
              details: row.details || "",
              team: mitarbeiterTeamName,
              languages: languages,
            });
            successfulUploads++;
          } catch (docError) {
            console.error(
              `Fehler beim Hinzufügen von Mitarbeiter ${name} zu Firebase:`,
              docError,
            );
            failedUploads++;
          }
        }

        setUploading(false);
        if (successfulUploads > 0) {
          setUploadSuccess(true);
          setUploadError(
            failedUploads > 0
              ? t("settings.import.uploadFailed", { count: failedUploads })
              : null,
          );
        } else {
          setUploadError(t("settings.import.noDataImported"));
        }
      };

      reader.onerror = () => {
        console.error("Fehler beim Lesen der Datei.");
        setUploadError(t("settings.import.readError"));
        setUploading(false);
      };

      reader.readAsText(csvFile);
    } catch (error: unknown) {
      console.error("Fehler beim Importieren in Firebase:", error);
      setUploadError(t("settings.import.importError"));
      setUploading(false);
    }
  };

  return (
    <div className="card">
      <div className="card-body">
        <h2 className="card-title">{t("settings.import.mitarbeiterTitle")}</h2>
      </div>
      <div className="card-body">
        <p>{t("settings.import.mitarbeiterDesc")}</p>
        {teams.length === 0 && !uploading && !uploadSuccess && (
          <p className="text-warning mt-2">
            {t("settings.import.noTeamsWarning")}
          </p>
        )}
        {uploadSuccess && (
          <p role="status" className="text-success">
            {t("settings.import.success")}
          </p>
        )}
        {uploadError && (
          <p role="alert" className="text-error">
            {t("settings.import.importErrorPrefix")}
            {uploadError}
          </p>
        )}
        <div className="card-actions flex flex-col gap-2">
          <input
            type="file"
            className="input"
            id="fileInputLabel"
            aria-label={t("settings.import.fileLabel")}
            accept=".csv, .tsv"
            onChange={handleFileChange}
          />
          <button
            className="btn btn-primary w-full"
            onClick={handleImport}
            disabled={uploading || !csvFile}
          >
            {uploading ? (
              <>
                <span className="loading loading-spinner loading-sm"></span>
                {t("settings.import.importing")}
              </>
            ) : (
              t("settings.import.importButton")
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ImportCSVToFirebase;
