"use client";

import React, { useMemo } from "react";
import { Position } from "@/app/lib/types";
import { getOffeneSchichten } from "@/app/lib/offeneSchichten";
import { useI18n } from "@/app/lib/i18n";

interface OffeneSchichtenKartenProps {
  positionenListe: Position[];
  team: string;
}

const OffeneSchichtenKarten: React.FC<OffeneSchichtenKartenProps> = ({
  positionenListe,
  team,
}) => {
  const { t } = useI18n();

  const offeneSchichten = useMemo(
    () => getOffeneSchichten(positionenListe, team),
    [positionenListe, team],
  );

  if (offeneSchichten.length === 0) {
    return <p>{t("openShifts.noOpenShifts")}</p>;
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
      {offeneSchichten.map((schicht, index) => (
        <div
          key={`${schicht.positionName}-${schicht.tag}-${schicht.von}-${index}`}
          className="card border border-error bg-error/10 shadow-sm p-2"
        >
          <p className="font-semibold">{schicht.positionName}</p>
          <p>
            <span className="font-bold">{schicht.tag}:</span> {schicht.von} -{" "}
            {schicht.bis}
          </p>
        </div>
      ))}
    </div>
  );
};

export default OffeneSchichtenKarten;
