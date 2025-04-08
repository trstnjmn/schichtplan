// Card.tsx
import React from "react";
import { Tag } from "@/app/lib/getPositionen";

interface AddPositionProps {
    label: string;
    timeTag: Tag;
}

const CardPosition = ({ label, timeTag }: AddPositionProps) => {
    return (
            <>
                {timeTag.von && timeTag.bis && (
                    <div className="card p-2 w-full mb-4">
                            <div className="hover:bg-base-200">
                                <p className="text-sm">{label}: {timeTag.von} - {timeTag.von} {timeTag.pause && (
                                    <span className="ml-2">+ Pause</span>
                                )}</p>
                                <p>{timeTag?.mitarbeiter}</p>
                            </div>
                    </div>
                )}
            </>
    );
};

export default CardPosition;
