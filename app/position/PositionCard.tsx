'use client';

import React from 'react';
import { Position } from '@/app/lib/getPosition';

interface PositionCardProps {
    position: Position;
    onEditClick: (position: Position) => void;
    onCopyClick: (position: Position) => void;
    onDeleteClick: (positionId: string) => void;
}

const PositionCard: React.FC<PositionCardProps> = ({
                                                       position,
                                                       onEditClick,
                                                       onCopyClick,
                                                       onDeleteClick,
                                                   }) => {
    return (
        <div key={position.positionsId} className="card bg-base-100 shadow-md">
            <div className="flex justify-between items-center bg-base-300/10 rounded-t-lg px-4 py-2 text-xl font-bold">
                <h2 className="card-title">{position.position}</h2>
                <div className="card-actions justify-end items-center">
                    {position.raeumungsposition && (
                        <span className="icon-[tabler--alert-triangle] size-5"></span>
                    )}
                    {position.funk && (
                        <span className="icon-[tabler--headset] size-5"></span>
                    )}
                    <span>{position.team}</span>
                </div>
            </div>
            <div className="p-4">
                <div>
                    <p><strong>{position.schicht}:</strong> {position.von} - {position.bis}</p>
                    <p><strong>Mitarbeiter:</strong> {position.mitarbeiter}</p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <p><strong>Details:</strong> {position.details}</p>
                    </div>
                    <div className="card-actions justify-end">
                        <button
                            className="btn btn-sm btn-primary"
                            aria-label="Schicht bearbeiten"
                            onClick={() => onEditClick(position)}
                        >
                            <span className="icon-[tabler--pencil] size-5"></span>
                        </button>
                        <button
                            className="btn btn-sm btn-info"
                            aria-label="Schicht kopieren"
                            onClick={() => onCopyClick(position)}
                        >
                            <span className="icon-[tabler--clipboard-data] size-5"></span>
                        </button>
                        <button
                            className="btn btn-sm btn-error"
                            aria-label="Schicht löschen"
                            onClick={() => onDeleteClick(position.positionsId!)}
                        >
                            <span className="icon-[tabler--trash] size-5"></span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PositionCard;