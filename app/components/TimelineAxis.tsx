"use client";

import React from "react";

interface TimelineAxisProps {
  hourTicks: number[];
  startMin: number;
  totalMin: number;
  labelClassName?: string;
}

const formatTime = (minutes: number): string => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
};

const tickLeft = (tick: number, startMin: number, totalMin: number) => ({
  left: `${((tick - startMin) / totalMin) * 100}%`,
});

/** Memoisiert: rendert nur neu, wenn sich der Zeitraum ändert – nicht bei Minuten-Ticks. */
export const TimelineHourLabels = React.memo(function TimelineHourLabels({
  hourTicks,
  startMin,
  totalMin,
  labelClassName = "text-base-content/70 leading-none mb-0.5 whitespace-nowrap",
}: TimelineAxisProps) {
  return (
    <>
      {hourTicks.map((tick) => (
        <div
          key={tick}
          className="absolute bottom-0 -translate-x-1/2 flex flex-col items-center"
          style={tickLeft(tick, startMin, totalMin)}
        >
          <span className={labelClassName}>{formatTime(tick)}</span>
          <div className="w-px h-2 bg-base-300"></div>
        </div>
      ))}
    </>
  );
});

/** Memoisiert: die vertikalen Stundenlinien pro Position/Gruppe. */
export const TimelineGridLines = React.memo(function TimelineGridLines({
  hourTicks,
  startMin,
  totalMin,
}: TimelineAxisProps) {
  return (
    <>
      {hourTicks.map((tick) => (
        <div
          key={tick}
          className="absolute inset-y-0 w-px bg-base-200/60"
          style={tickLeft(tick, startMin, totalMin)}
        ></div>
      ))}
    </>
  );
});
