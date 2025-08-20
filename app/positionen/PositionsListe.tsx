// app/components/PositionsListe.tsx
import React from 'react';
import { Position } from "@/app/lib/types";
import {FunkIcon, RaeumungspositionIcon, TeamHeader, ElderIcon, ChairIcon, LanguagesIcon} from "@/app/components/Icons";

interface PositionsListeProps {
    positions: Position[];
    handleEditClick: (position: Position) => void;
    handleCopyClick: (position: Position) => void;
    handlePositionDeleted: (deletedPositionId: string) => Promise<void>;
}

const PositionsListe: React.FC<PositionsListeProps> = ({
                                                           positions,
                                                           handleEditClick,
                                                           handleCopyClick,
                                                           handlePositionDeleted
                                                       }) => {
    return (
        <div className='overflow-x-auto w-full rounded-lg shadow-xl'>
            <table className='table table-zebra w-full'>
                <thead>
                <tr className='bg-base-300/20'>
                    <th>Position</th>
                    <th>Team</th>
                    <th>Einsatz</th>
                    <th>Sprache</th>
                    <th>Tage & Zeiten</th>
                    <th>Information</th>
                    <th>Aktionen</th>
                </tr>
                </thead>
                <tbody className='text-lg'>
                {positions.length > 0 ? (
                    positions.map((pos) => (
                        <tr key={pos.positionsId}>
                            <td><strong>{pos.position}</strong></td>
                            <td>{pos.team && <TeamHeader teamHeader={pos.team} />}</td>
                            <td>
                                <div className='flex flex-row items-center gap-2'>
                                    {pos.funk && <FunkIcon />}
                                    {pos.raeumungsposition && <RaeumungspositionIcon />}
                                    {pos.elder && <ElderIcon />}
                                </div>
                            </td>
                            <td>{pos.language}</td>
                            <td>
                            {pos.tags && pos.tags.length > 0 ? (
                                    pos.tags.map((dayWithTimeSlots, tagIndex) => (
                                        <div key={tagIndex}>
                                            <strong>{dayWithTimeSlots.tag}: </strong>
                                            {dayWithTimeSlots.timeSlots.map((timeSlot, index) => (
                                                <span key={index}>
                                                    {timeSlot.von}-{timeSlot.bis}
                                                    {index < dayWithTimeSlots.timeSlots.length - 1 && ', '}
                                                </span>
                                            ))}
                                        </div>
                                    ))
                                ) : (
                                    <span className="text-gray-500 italic">Keine Zeiten zugewiesen.</span>
                                )}
                            </td>
                            <td><div className='w-[20rem] truncate'>{pos.details}</div></td>
                            <td className='flex flex-row gap-1 justify-center items-center h-full'>
                                <button onClick={() => handleEditClick(pos)}
                                        className='btn btn-circle btn-text btn-sm'
                                        aria-label='Position bearbeiten'>
                                    <span className='icon-[tabler--pencil] size-5'></span>
                                </button>
                                <button onClick={() => handleCopyClick(pos)}
                                        className='btn btn-circle btn-text btn-sm'
                                        aria-label='Position kopieren'>
                                    <span className='icon-[tabler--clipboard-data] size-5'></span>
                                </button>
                                <button onClick={() => pos.positionsId && handlePositionDeleted(pos.positionsId)}
                                        className='btn btn-circle btn-text btn-error'
                                        aria-label='Position löschen'>
                                    <span className='icon-[tabler--trash] size-5'></span>
                                </button>
                            </td>
                        </tr>
                    ))
                ) : (
                    <tr>
                        <td colSpan={10} className='text-center py-4'>
                            {positions.length === 0 ? 'Noch keine Positionen vorhanden.' : 'Keine passenden Positionen gefunden.'}
                        </td>
                    </tr>
                )}
                </tbody>
            </table>
        </div>
    );
};

export default PositionsListe;