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
    localStorage.setItem("selectedTeam", value);
    onChange(value);
  };

  return (
    <div className="flex items-center w-full">
      <select
        id="teamFilter"
        className={`select select-bordered ${filterValue ? "border-primary border-2 text-primary font-semibold" : ""}`}
        value={filterValue}
        onChange={(e) => handleChange(e.target.value)}
      >
        <option value="">Alle Teams</option>
        {teams.map((team) => (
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
