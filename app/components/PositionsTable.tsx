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
        <div className="">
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
        <div className="card rounded-lg my-4 border">
            <div className="overflow-x-auto w-full rounded-lg">
                <table className="table-striped table">
                    <thead onClick={toggleBody} className="cursor-pointer">
                    <tr className="bg-base-300/20 card-title mb-2.5 rounded-lg w-full">
                        <th className='flex flex-row gap-2 items-center'>
                            {openBody ? <span className="icon-[tabler--chevron-up] size-5"></span> :
                                <span className="icon-[tabler--chevron-down] size-5"></span>}
                            <strong className='text-lg'>{positionName}</strong>
                            {firstTeam && <TeamHeader teamHeader={firstTeam} />}
                            {isRaeumungsposition && <RaeumungspositionIcon />}
                            {hasFunk && <FunkIcon />}
                        </th>
                        <th className="hidden md:table-cell max-w-sm"></th>
                        <th></th>
                    </tr>
                    </thead>
                    {openBody && (
                        <tbody>
                        {positionen.map((pos) => (
                            <tr key={pos.positionsId}>
                                <td>
                                    <p><strong>{pos.schicht}:</strong> {pos.von} - {pos.bis}</p>
                                    <p className="md:hidden max-w-[200px] overflow-hidden">{pos.details}</p>
                                </td>
                                <td className="hidden md:table-cell max-w-sm overflow-hidden">{pos.details}</td>
                                <td>
                                    <div className="flex felx-wrap gap-1">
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
        </div>
    );
};

export default PositionTable;