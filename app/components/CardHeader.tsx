'use client';

import {FunkIcon, RaeumungspositionIcon, TeamHeader, ElderIcon} from "@/app/components/Icons";
import React, {} from "react";

interface CardHeaderProbs {
    item: {
        position?: string;
        name?: string;
        team: string;
        extraschicht?: boolean;
        raeumungsposition?: boolean;
        funk?: boolean;
        elder?: boolean;
        details?: string;
    };
}

export const CardHeader = ({ item }: CardHeaderProbs) => {
    return (
        <div className='card-title mb-2.5 flex flex-row gap-2 justify-between'>
            <h2 className="">{item.name || item.position}</h2>
            <div className='flex justify-start items-center gap-2'>
                <TeamHeader teamHeader={item.team}/>
                {item.raeumungsposition && (
                    <RaeumungspositionIcon/>
                )}
                {item.funk && (
                    <FunkIcon/>
                )}
                {item.elder && (
                    <ElderIcon/>
                )}
            </div>
        </div>
    );
};
