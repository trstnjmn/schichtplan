import React from "react";

export const RaeumungspositionIcon = () => {
    return (
        <>
            <span className="icon-[tabler--alert-triangle] size-5 text-orange-600" title="Räumungsordner"></span>
        </>
    )
}

export const FunkIcon = () => {
    return (
        <>
            <span className="icon-[tabler--headset] size-5" title="Funk"></span>
        </>
    )
}

export const ExtraSchichtIcon = () => {
    return (
        <>
            <span className="icon-[tabler--clock-plus] size-5" title="Extraschicht"></span>
        </>
    )
}

interface TeamIconProps {
    team: string;
}

export const TeamIcon: React.FC<TeamIconProps> = ({ team }) => {
    let textColorClass = '';

    switch (team) {
        case "Rot":
            textColorClass = "text-red-500";
            break;
        case "Blau":
            textColorClass = "text-blue-500";
            break;
        case "Grün":
            textColorClass = "text-green-500";
            break;
        default:
            textColorClass = "";
            break;
    }

    return (
        <>
            <span className={textColorClass} title={`Team: ${team}`}>{team}</span>
        </>
    )
}

