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
        <div className='flex flex-col gap-2 mb-2'>
            <h2 className='card-title'>{item.name || item.position}</h2>
            <div className='flex flex-row gap-2 '>
                <div className='text-lg'>Team: {item.team}</div>
                 <div className='flex gap-2 flex justify-end items-center'>   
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
        </div>
    );
};
