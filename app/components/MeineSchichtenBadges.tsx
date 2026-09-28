"use client";

import React from "react";
import { useI18n } from "@/app/lib/i18n";

interface MeineSchichtenBadgesProps {
  sitzplatz?: boolean;
  funk?: boolean;
  hasOpenEnd?: boolean;
  isFirstShiftOfDay?: boolean;
  isLastShiftOfDay?: boolean;
  isLastOnPosition?: boolean;
  hasParkausweis?: boolean;
}

export default function MeineSchichtenBadges({
  sitzplatz,
  funk,
  hasOpenEnd,
  isFirstShiftOfDay,
  isLastShiftOfDay,
  isLastOnPosition,
  hasParkausweis,
}: MeineSchichtenBadgesProps) {
  const { t } = useI18n();

  return (
    <div className="flex flex-wrap gap-2.5 items-center">
      {sitzplatz && (
        <span className="badge badge-lg badge-accent">
          {t("myShifts.longShift")}
        </span>
      )}
      {funk && (
        <span className="badge badge-lg badge-success">{t("filter.funk")}</span>
      )}
      {isFirstShiftOfDay && !isLastShiftOfDay && (
        <span className="badge badge-lg badge-primary">
          {t("myShifts.firstShift")}
        </span>
      )}
      {isLastShiftOfDay && !isFirstShiftOfDay && (
        <span className="badge badge-lg badge-primary">
          {t("myShifts.lastShift")}
        </span>
      )}
      {isLastOnPosition && hasOpenEnd && (
        <span
          className="badge badge-lg badge-warning"
          title={t("myShifts.openEndHint")}
        >
          {t("myShifts.openEnd")}
        </span>
      )}
      {isLastOnPosition && !hasOpenEnd && (
        <span className="badge badge-lg badge-warning">
          {t("myShifts.noHandover")}
        </span>
      )}
      {hasParkausweis && (
        <span className="badge badge-lg badge-warning">
          {t("myShifts.parkingPass")}
        </span>
      )}
    </div>
  );
}
