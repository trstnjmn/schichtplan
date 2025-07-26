'use client';

import React, { useState, useCallback, useRef, useEffect } from "react";
import { Position } from "@/app/lib/types";
import { FunkIcon, RaeumungspositionIcon, TeamHeader, ElderIcon } from "@/app/components/Icons";

interface PositionTableProps {
    groupedPositionen: { [key: string]: Position[] };
    onEditClick: (position: Position) => void;
    onCopyClick: (position: Position) => void;
    onDeleteClick: (positionId: string) => void;
    onBulkEditClick?: (selectedPositions: Position[]) => void;
    enableSelection?: boolean;
}

const PositionTable: React.FC<PositionTableProps> = ({
                                                         groupedPositionen,
                                                         onEditClick,
                                                         onCopyClick,
                                                         onDeleteClick,
                                                         onBulkEditClick,
                                                         enableSelection = false
                                                     }) => {
    const [selectedPositionIds, setSelectedPositionIds] = useState<Set<string>>(new Set());

    // Wenn Auswahl deaktiviert wird, Auswahl zurücksetzen
    useEffect(() => {
        if (!enableSelection) {
            setSelectedPositionIds(new Set());
        }
    }, [enableSelection]);


    const handleSelectPosition = useCallback((positionId: string, isSelected: boolean) => {
        setSelectedPositionIds(prev => {
            const newSet = new Set(prev);
            if (isSelected) {
                newSet.add(positionId);
            } else {
                newSet.delete(positionId);
            }
            return newSet;
        });
    }, []);

    const handleSelectAllInGroup = useCallback((positionIds: string[], selectAll: boolean) => {
        setSelectedPositionIds(prev => {
            const newSet = new Set(prev);
            positionIds.forEach(id => {
                if (selectAll) {
                    newSet.add(id);
                } else {
                    newSet.delete(id);
                }
            });
            return newSet;
        });
    }, []);

    const handleBulkEdit = () => {
        if (!onBulkEditClick) return;

        const selectedPositions: Position[] = [];
        Object.values(groupedPositionen).flat().forEach(pos => {
            if (pos.positionsId && selectedPositionIds.has(pos.positionsId)) {
                selectedPositions.push(pos);
            }
        });
        if (selectedPositions.length > 0) {
            onBulkEditClick(selectedPositions);
            setSelectedPositionIds(new Set());
        }
    };

    const totalSelectedCount = selectedPositionIds.size;

    return (
        <div className="">
            {enableSelection && totalSelectedCount > 0 && (
                <div className="flex justify-end p-2">
                    <button className="btn btn-primary" onClick={handleBulkEdit}>
                        {`Ausgewählte ${totalSelectedCount} Position(en) bearbeiten`}
                    </button>
                </div>
            )}
            {Object.keys(groupedPositionen).sort().map(positionName => {
                const positionen = groupedPositionen[positionName];
                const firstPositionInGroup = positionen.length > 0 ? positionen[0] : null;
                const firstTeam = firstPositionInGroup ? firstPositionInGroup.team : '';
                const hasFunk = firstPositionInGroup ? firstPositionInGroup.funk : false;
                const isRaeumungsposition = firstPositionInGroup ? firstPositionInGroup.raeumungsposition : false;
                const hasElder = firstPositionInGroup ? firstPositionInGroup.elder : false;

                const groupPositionIds = positionen.map(pos => pos.positionsId!).filter(Boolean);
                const allSelectedInGroup = groupPositionIds.every(id => selectedPositionIds.has(id));
                const indeterminate = groupPositionIds.some(id => selectedPositionIds.has(id)) && !allSelectedInGroup;


                return (
                    <CollapsiblePositionTable
                        key={positionName}
                        positionName={positionName}
                        positionen={positionen}
                        firstTeam={firstTeam}
                        hasFunk={hasFunk}
                        isRaeumungsposition={isRaeumungsposition}
                        hasElder={hasElder}
                        onEditClick={onEditClick}
                        onCopyClick={onCopyClick}
                        onDeleteClick={onDeleteClick}
                        selectedPositionIds={enableSelection ? selectedPositionIds : new Set()}
                        onSelectPosition={enableSelection ? handleSelectPosition : () => {}}
                        onSelectAllInGroup={enableSelection ? handleSelectAllInGroup : () => {}}
                        allSelectedInGroup={enableSelection ? allSelectedInGroup : false}
                        indeterminate={enableSelection ? indeterminate : false}
                        enableSelection={enableSelection}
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
    hasElder: boolean;
    onEditClick: (position: Position) => void;
    onCopyClick: (position: Position) => void;
    onDeleteClick: (positionId: string) => void;
    selectedPositionIds: Set<string>;
    onSelectPosition: (positionId: string, isSelected: boolean) => void;
    onSelectAllInGroup: (positionIds: string[], selectAll: boolean) => void;
    allSelectedInGroup: boolean;
    indeterminate: boolean;
    enableSelection: boolean;
}

const CollapsiblePositionTable: React.FC<CollapsiblePositionTableProps> = ({
                                                                               positionName,
                                                                               positionen,
                                                                               firstTeam,
                                                                               hasFunk,
                                                                               isRaeumungsposition,
                                                                               hasElder,
                                                                               onEditClick,
                                                                               onCopyClick,
                                                                               onDeleteClick,
                                                                               selectedPositionIds,
                                                                               onSelectPosition,
                                                                               onSelectAllInGroup,
                                                                               allSelectedInGroup,
                                                                               indeterminate,
                                                                               enableSelection
                                                                           }) => {
    const [openBody, setOpenBody] = useState(true);
    const checkboxRef = useRef<HTMLInputElement>(null);

    const toggleBody = useCallback(() => {
        setOpenBody(prevOpenBody => !prevOpenBody);
    }, [setOpenBody]);

    // Setzt den indeterminate Zustand der "Alle auswählen"-Checkbox
    useEffect(() => {
        if (checkboxRef.current) {
            checkboxRef.current.indeterminate = indeterminate;
        }
    }, [indeterminate]);

    const groupPositionIds = positionen.map(pos => pos.positionsId!).filter(Boolean);

    return (
        <div className='card rounded-lg my-4 border'>
            <div className='overflow-x-auto w-full rounded-lg'>
                <table className='table-striped table'>
                    <thead onClick={toggleBody} className='cursor-pointer'>
                    <tr className='bg-base-300/20 card-title rounded-lg w-full'>
                        <th className='flex flex-row gap-2 items-center'>
                            {enableSelection && (
                                <input
                                    type='checkbox'
                                    className="checkbox bg-white"
                                    checked={allSelectedInGroup}
                                    onChange={(e) => onSelectAllInGroup(groupPositionIds, e.target.checked)}
                                    ref={checkboxRef} // Referenz für indeterminate state
                                    onClick={(e) => e.stopPropagation()}
                                />
                            )}
                            {openBody ? <span className='icon-[tabler--chevron-up] size-5'></span> :
                                <span className='icon-[tabler--chevron-down] size-5'></span>}
                            <strong className='text-lg'>{positionName}</strong>
                            {firstTeam && <TeamHeader teamHeader={firstTeam} />}
                            {isRaeumungsposition && <RaeumungspositionIcon />}
                            {hasFunk && <FunkIcon />}
                            {hasElder && <ElderIcon />}
                        </th>
                        <th className='table-cell max-w-sm'></th>
                    </tr>
                    </thead>
                    {openBody && (
                        <tbody>
                        {positionen.map((pos) => (
                            <tr key={pos.positionsId}>
                                <td className='max-w-[200px]'>
                                    <label className='flex items-center gap-2'>
                                        {enableSelection && (
                                            <input
                                                type='checkbox'
                                                className='checkbox bg-white'
                                                checked={pos.positionsId ? selectedPositionIds.has(pos.positionsId) : false}
                                                onChange={(e) => pos.positionsId && onSelectPosition(pos.positionsId, e.target.checked)}
                                            />
                                        )}
                                        <div>
                                            <p><strong>{pos.schicht}:</strong> {pos.von} - {pos.bis}</p>
                                            <p className='max-w-[200px] overflow-hidden'>{pos.details}</p>
                                        </div>
                                    </label>
                                </td>
                                <td className='flex flex-row'>
                                        <button onClick={() => onEditClick(pos)}
                                                className='btn btn-circle btn-text'
                                                aria-label='Schicht bearbeiten'
                                        >
                                            <span className='icon-[tabler--pencil] size-5'></span>
                                        </button>
                                        <button onClick={() => onCopyClick(pos)}
                                                className='btn btn-circle btn-text'
                                                aria-label='Schicht kopieren'
                                        >
                                            <span className='icon-[tabler--clipboard-data] size-5'></span>
                                        </button>
                                        <button onClick={() => onDeleteClick(pos.positionsId!)}
                                                className='btn btn-circle btn-text btn-error'
                                                aria-label='Schicht löschen'
                                        >
                                            <span className='icon-[tabler--trash] size-5'></span>
                                        </button>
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
