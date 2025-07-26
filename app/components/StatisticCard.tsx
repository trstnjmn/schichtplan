// app/components/StatisticCard.tsx
import React from 'react';

interface StatisticCardProps {
    title: string;
    value: React.ReactNode;
}

export const StatisticCard: React.FC<StatisticCardProps> = ({ title, value }) => {
    return (
        <div className='card col-span-1 border text-center'>
            <div className='card-title p-2 bg-base-300/10'>
                {title}
            </div>
            <div className='card-body p-4 text-xl'>
                {value}
            </div>
        </div>
    );
};