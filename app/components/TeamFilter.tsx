import React from 'react';

interface TeamFilterProps {
    teams: string[];
    filterValue: string;
    onChange: (value: string) => void;
}

const TeamFilter: React.FC<TeamFilterProps> = ({ teams, filterValue, onChange }) => {
    return (
        <div className="flex items-center mb-2">
            <label htmlFor="teamFilter" className="mr-2">Team filtern:</label>
            <select
                id="teamFilter"
                className="select select-bordered w-full max-w-xs"
                value={filterValue}
                onChange={(e) => onChange(e.target.value)}
            >
                <option value="">Alle Teams</option>
                {teams.map(team => (
                    <option key={team} value={team}>{team}</option>
                ))}
            </select>
        </div>
    );
};

export default TeamFilter;