'use client';

import React from 'react';
import { Teams } from "@/app/lib/types";
import getTeams from "@/app/lib/getTeams";

interface TeamFilterProps {
    filterValue: string;
    onChange: (value: string) => void;
}

const TeamFilter: React.FC<TeamFilterProps> = ({ filterValue, onChange }) => {
    const [teams, setTeams] = React.useState<Teams[]>([]);

    React.useEffect(() => {
        getTeams((fetchedTeams) => {
            setTeams(fetchedTeams);
        });
    }, []);

    const handleChange = (value: string) => {
        sessionStorage.setItem('selectedTeam', value);
        onChange(value);
    };

    return (
        <div className="flex items-center mb-2">
            <select
                id="teamFilter"
                className="select select-bordered w-full max-w-xs"
                value={filterValue}
                onChange={(e) => handleChange(e.target.value)}
            >
                <option value="">Alle Teams</option>
                {teams.map(team => (
                    <option key={team.teamId} value={team.team}>{team.team}</option>
                ))}
            </select>
        </div>
    );
};

export default TeamFilter;
