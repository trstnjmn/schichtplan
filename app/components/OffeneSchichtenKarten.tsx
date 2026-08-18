"use client";

import React, { useMemo } from "react";
import { Position } from "@/app/lib/types";
import { WEEKDAYS_DATE_MAPPING as weekdays } from "@/app/lib/weekdays";
import { useI18n } from "@/app/lib/i18n";

interface OffeneSchichtenKartenProps {
  positionenListe: Position[];
  team: string;
}

interface OffeneSchicht {
  positionName: string;
  tag: string;
  von: string;
  bis: string;
}

const OffeneSchichtenKarten: React.FC<OffeneSchichtenKartenProps> = ({
  positionenListe,
  team,
}) => {
  const { t } = useI18n();

  const offeneSchichten = useMemo<OffeneSchicht[]>(() => {
    const result: OffeneSchicht[] = [];

    positionenListe.forEach((position) => {
      if (!position.team || position.team !== team) return;

      position.tags?.forEach((dayWithTimeSlots) => {
        dayWithTimeSlots.timeSlots.forEach((timeSlot, index) => {
          const timeSlotKey = `${dayWithTimeSlots.tag}-${index}`;
          const assignmentDetails = position.assignments?.[timeSlotKey];
          const istZugewiesen =
            !!assignmentDetails && !!assignmentDetails.mitarbeiterId;
          if (istZugewiesen) return;

          result.push({
            positionName: position.position,
            tag: dayWithTimeSlots.tag,
            von: timeSlot.von,
            bis: timeSlot.bis,
          });
        });
      });
    });

    result.sort((a, b) => {
      const nameCompare = a.positionName.localeCompare(b.positionName);
      if (nameCompare !== 0) return nameCompare;
      const dayA = weekdays.indexOf(a.tag);
      const dayB = weekdays.indexOf(b.tag);
      if (dayA !== dayB) return dayA - dayB;
      return (a.von || "").localeCompare(b.von || "");
    });

    return result;
  }, [positionenListe, team]);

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
