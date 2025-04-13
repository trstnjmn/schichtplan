import React from 'react';
import { Position } from "@/app/lib/types";
import {FunkIcon, RaeumungspositionIcon, TeamIcon} from "@/app/components/Icons";

interface PositionCardUebersichtProps {
    position: Position;
    zugewiesenAn: string | null;
}

const PositionCardUebersicht: React.FC<PositionCardUebersichtProps> = ({ position, zugewiesenAn }) => {
    return (
        <div className="card bg-base-100 shadow-md">
            <div className="flex justify-between items-center bg-base-300/10 rounded-t-lg px-4 py-2 text-xl font-bold">
                    <h2 className="card-title">{position.position}</h2>
                <div className="flex justify-end items-center gap-2">
                {position.raeumungsposition && (
                        <RaeumungspositionIcon/>
                    )}
                    {position.funk && (
                        <FunkIcon/>
                    )}
                    <TeamIcon team={position.team}/>
                </div>
            </div>
            <div className="card-body">
                <div className="flex-row">
                    <p>{position.schicht}: {position.von} - {position.bis}</p>
                </div>
                {zugewiesenAn ? (
                    <p className="badge badge-soft"><strong>{zugewiesenAn}</strong></p>
                ) : (
                    <p className="text-error"><span className="badge badge-soft badge-error text-xs">Nicht zugewiesen</span></p>
                )}
            </div>
        </div>
    );
};

export default PositionCardUebersicht;