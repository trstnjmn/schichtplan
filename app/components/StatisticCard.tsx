// app/components/StatisticCard.tsx
import React from 'react';

interface StatisticCardProps {
    title: string;
    value: React.ReactNode; // Can be string, number, or JSX for lists
}

export const StatisticCard: React.FC<StatisticCardProps> = ({ title, value }) => {
    return (
        <div className="card col-span-1 border text-center hover:border-secondary hover:bg-secondary-content">
            <div className="card-title p-2 bg-base-300/10">
                {title}
            </div>
            <div className="card-body p-2 text-xl">
                {value}
            </div>
        </div>
    );
};