"use client";

import React from "react";
import { useData } from "@/app/lib/DataProvider";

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

  const handleChange = (value: string) => {
    sessionStorage.setItem("selectedTeam", value);
    onChange(value);
  };

  return (
    <div className="flex items-center">
      <select
        id="teamFilter"
        className="select select-bordered"
        value={filterValue}
        onChange={(e) => handleChange(e.target.value)}
      >
        <option value="">Alle Teams</option>
        {teams
          .filter((team) => team.team !== "Nicht zugewiesen") // echtes Team aus Dropdown entfernen
          .map((team) => (
            <option key={team.teamId} value={team.team}>
              {team.team}
            </option>
          ))}
        {showUnassigned && (
          <option value="Nicht zugewiesen">Nicht zugewiesen</option>
        )}
      </select>
    </div>
  );
};

export default TeamFilter;
