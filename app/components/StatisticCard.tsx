// app/components/StatisticCard.tsx
import React from "react";

interface StatisticCardProps {
  title: string;
  value: React.ReactNode;
  info?: React.ReactNode;
}

export const StatisticCard: React.FC<StatisticCardProps> = ({
  title,
  value,
  info,
}) => {
  return (
    <div className="card bg-base-100 shadow-xl p-4">
      <div className="card-header p-0">
        <h2 className="card-title">{title}</h2>
      </div>
      <div className="card-body p-0">
        <div className="divider my-0"></div>
        {value}
        {info && <p className="text-sm text-base-content/60 mt-2">{info}</p>}
      </div>
    </div>
  );
};
