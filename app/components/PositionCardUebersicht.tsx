import React from 'react';
import { Position } from "@/app/lib/types";
import {CardHeader} from "@/app/components/CardHeader";

interface PositionCardUebersichtProps {
    position: Position;
    zugewiesenAn: string | null;
}

const PositionCardUebersicht: React.FC<PositionCardUebersichtProps> = ({ position, zugewiesenAn }) => {
    return (
        <div className="card bg-base-100 shadow-md">
            <CardHeader item={position}/>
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