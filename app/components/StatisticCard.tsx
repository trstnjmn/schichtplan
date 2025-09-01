// app/components/StatisticCard.tsx
import React from 'react';

interface StatisticCardProps {
    title: string;
    value: React.ReactNode;
}

export const StatisticCard: React.FC<StatisticCardProps> = ({ title, value }) => {
    return (
        <div className='card w-full shadow-xl bg-base-100 p-4'>
            <div className='card-header p-0'>
                <h5 className='card-title'>
                    {title}
                </h5>
            </div>
            <div className='card-body p-0'>
                <div className="divider my-0"></div>
                {value}
            </div>
        </div>
    );
};