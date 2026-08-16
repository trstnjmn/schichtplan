"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Position, Mitarbeiter } from "@/app/lib/types";
import { auth } from "@/app/lib/firebase";

interface SitzplatzUebersichtProps {
  positionenListe: Position[];
  mitarbeiterListe: Mitarbeiter[];
  teamFilterPositionen?: string;
}

const SitzplatzUebersicht: React.FC<SitzplatzUebersichtProps> = ({
  positionenListe,
  mitarbeiterListe,
  teamFilterPositionen,
}) => {
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      setIsAdmin(!!user);
    });
    return () => unsubscribe();
  }, []);

  const mitarbeiterMap = useMemo(() => {
    const map = new Map<string, string>();
    mitarbeiterListe.forEach((m) => {
      if (m.mitarbeiterId) {
        map.set(m.mitarbeiterId, m.name);
      }
    });
    return map;
  }, [mitarbeiterListe]);

  const sitzplatzPositions = useMemo(() => {
    return positionenListe
      .filter(
        (position) =>
          position.sitzplatz &&
          (!teamFilterPositionen ||
            (teamFilterPositionen === "Nicht zugewiesen"
              ? !position.team
              : position.team === teamFilterPositionen)),
      )
      .sort((a, b) => {
        if (a.team !== b.team) return a.team.localeCompare(b.team);
        return a.position.localeCompare(b.position);
      });
  }, [positionenListe, teamFilterPositionen]);

  const exportRows = useMemo(() => {
    const rows: { position: string; mitarbeiter: string }[] = [];
    sitzplatzPositions.forEach((position) => {
      const namenSet = new Set<string>();
      if (position.assignments) {
        Object.values(position.assignments).forEach((details) => {
          if (
            details &&
            typeof details === "object" &&
            "mitarbeiterId" in details
          ) {
            const name = mitarbeiterMap.get(
              (details as { mitarbeiterId: string }).mitarbeiterId,
            );
            if (name) namenSet.add(name);
          }
        });
      }
      namenSet.forEach((name) => {
        rows.push({ position: position.position, mitarbeiter: name });
      });
    });
    return rows;
  }, [sitzplatzPositions, mitarbeiterMap]);

  const downloadTable = () => {
    if (exportRows.length === 0) return;

    const delimiter = "\t";
    const filename = `Dauerpositionen_${new Date().toLocaleDateString("de-DE").replace(/\./g, "-")}.tsv`;
    const headers = ["Position", "Mitarbeiter"];
    const dataRows = [headers.join(delimiter)];

    exportRows.forEach((row) => {
      dataRows.push([row.position, row.mitarbeiter].join(delimiter));
    });

    const fileData = dataRows.join("\n");
    const blob = new Blob([fileData], {
      type: "text/tsv;charset=utf-8;",
    });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.setAttribute("href", url);
    a.setAttribute("download", filename);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
      <div className="flex items-center justify-between mb-4 col-span-full">
        {isAdmin && exportRows.length > 0 && (
          <button className="btn btn-primary" onClick={downloadTable}>
            Als Tabelle herunterladen
          </button>
        )}
      </div>
      {sitzplatzPositions.length === 0 ? (
        <div className="col-span-full text-center py-8">
          <p className="text-gray-500">
            Keine Positionen mit Dauerposition gefunden.
          </p>
        </div>
      ) : (
        sitzplatzPositions.map((position) => {
          const zugewieseneNamen = new Set<string>();
          if (position.assignments) {
            Object.values(position.assignments).forEach((details) => {
              if (
                details &&
                typeof details === "object" &&
                "mitarbeiterId" in details
              ) {
                const name = mitarbeiterMap.get(
                  (details as { mitarbeiterId: string }).mitarbeiterId,
                );
                if (name) zugewieseneNamen.add(name);
              }
            });
          }

          return (
            <div
              key={position.positionsId || position.position}
              className="card bg-base-100 shadow-xl"
            >
              <div className="card-body">
                <h3 className="card-title text-base">
                  {position.position}{" "}
                  <span className="font-normal ml-2">
                    {position.team} / {position.language}
                  </span>
                </h3>
                <div className="flex flex-wrap gap-2 items-center">
                  <div className="mt-2">
                    {zugewieseneNamen.size > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {Array.from(zugewieseneNamen).map((name) => (
                          <span
                            key={name}
                            className="badge badge-outline badge-success"
                          >
                            {name}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="badge badge-outline badge-error">
                        Nicht zugewiesen
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
};

export default SitzplatzUebersicht;
