"use client";

import React from "react";
import { useData } from "@/app/lib/DataProvider";
import { useI18n } from "@/app/lib/i18n";
import { UNASSIGNED_TEAM } from "@/app/lib/filterValues";

interface TeamFilterProps {
  filterValue: string;
  onChange: (value: string) => void;
  showUnassigned?: boolean;
}

const TeamFilter: React.FC<TeamFilterProps> = ({
  filterValue,
  onChange,
  showUnassigned = false,
}) => {
  const { teams } = useData();
  const { t } = useI18n();

  const handleChange = (value: string) => {
    localStorage.setItem("selectedTeam", value);
    onChange(value);
  };

  return (
    <div className="flex items-center w-full">
      <select
        id="teamFilter"
        aria-label={t("filter.allTeams")}
        className={`select select-bordered ${filterValue ? "border-primary border-2 text-primary font-semibold" : ""}`}
        value={filterValue}
        onChange={(e) => handleChange(e.target.value)}
      >
        <option value="">{t("filter.allTeams")}</option>
        {teams.map((team) => (
          <option key={team.teamId} value={team.team}>
            {team.team}
          </option>
        ))}
        {showUnassigned && (
          <option value={UNASSIGNED_TEAM}>{t("filter.unassigned")}</option>
        )}
      </select>
    </div>
  );
};

export default TeamFilter;
