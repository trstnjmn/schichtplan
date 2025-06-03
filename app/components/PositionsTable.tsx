'use client';

import React, { useState, useCallback } from "react";
import { Position } from "@/app/lib/types";
import { FunkIcon, RaeumungspositionIcon, TeamHeader } from "@/app/components/Icons";

interface PositionTableProps {
    groupedPositionen: { [key: string]: Position[] };
    onEditClick: (position: Position) => void;
    onCopyClick: (position: Position) => void;
    onDeleteClick: (positionId: string) => void;
}

const PositionTable: React.FC<PositionTableProps> = ({ groupedPositionen, onEditClick, onCopyClick, onDeleteClick }) => {
    return (
        <div>
            {Object.keys(groupedPositionen).sort().map(positionName => {
                const positionen = groupedPositionen[positionName];
                const firstTeam = positionen.length > 0 ? positionen[0].team : '';
                const hasFunk = positionen.length > 0 ? positionen[0].funk : false;
                const isRaeumungsposition = positionen.length > 0 ? positionen[0].raeumungsposition : false;

                return (
                    <CollapsiblePositionTable
                        key={positionName}
                        positionName={positionName}
                        positionen={positionen}
                        firstTeam={firstTeam}
                        hasFunk={hasFunk}
                        isRaeumungsposition={isRaeumungsposition}
                        onEditClick={onEditClick}
                        onCopyClick={onCopyClick}
                        onDeleteClick={onDeleteClick}
                    />
                );
            })}
        </div>
    );
};

interface CollapsiblePositionTableProps {
    positionName: string;
    positionen: Position[];
    firstTeam: string;
    hasFunk: boolean;
    isRaeumungsposition: boolean;
    onEditClick: (position: Position) => void;
    onCopyClick: (position: Position) => void;
    onDeleteClick: (positionId: string) => void;
}

const CollapsiblePositionTable: React.FC<CollapsiblePositionTableProps> = ({
                                                                               positionName,
                                                                               positionen,
                                                                               firstTeam,
                                                                               hasFunk,
                                                                               isRaeumungsposition,
                                                                               onEditClick,
                                                                               onCopyClick,
                                                                               onDeleteClick
                                                                           }) => {
    const [openBody, setOpenBody] = useState(true);

    const toggleBody = useCallback(() => {
        setOpenBody(prevOpenBody => !prevOpenBody);
    }, [setOpenBody]);

    return (
        <div className="p-4 bg-white border-base border rounded-lg mb-4">
            <table className="table-striped table">
                <thead onClick={toggleBody} className="cursor-pointer">
                <tr>
                    <th className='flex flex-row gap-2 items-center '>
                        {openBody ? <span className="icon-[tabler--chevron-up] size-5"></span> :
                            <span className="icon-[tabler--chevron-down] size-5"></span>}
                        <strong className='text-lg'>{positionName}</strong>
                        {firstTeam && <TeamHeader teamHeader={firstTeam} />}
                        {isRaeumungsposition && <RaeumungspositionIcon />}
                        {hasFunk && <FunkIcon />}
                    </th>
                </tr>
                </thead>
                {openBody && (
                    <tbody>
                    {positionen.map((pos) => (
                        <tr key={pos.positionsId}>
                            <td>
                                <p><strong>{pos.schicht}:</strong> {pos.von} - {pos.bis}</p>
                                <p className="md:hidden">{pos.details}</p>
                            </td>
                            <td className="hidden md:table-cell">{pos.details}</td>
                            <td>
                                <div className="flex justify-center space-x-2">
                                    <button onClick={() => onEditClick(pos)}
                                            className="btn btn-circle btn-text btn-sm"
                                            aria-label="Schicht bearbeiten"
                                    >
                                        <span className="icon-[tabler--pencil] size-5"></span>
                                    </button>
                                    <button onClick={() => onCopyClick(pos)}
                                            className="btn btn-circle btn-text btn-sm"
                                            aria-label="Schicht kopieren"
                                    >
                                        <span className="icon-[tabler--clipboard-data] size-5"></span>
                                    </button>
                                    <button onClick={() => onDeleteClick(pos.positionsId!)}
                                            className="btn btn-circle btn-text btn-sm"
                                            aria-label="Schicht löschen"
                                    >
                                        <span className="icon-[tabler--trash] size-5"></span>
                                    </button>
                                </div>
                            </td>
                        </tr>
                    ))}
                    </tbody>
                )}
            </table>
        </div>
    );
};

export default PositionTable;