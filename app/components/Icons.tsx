import React from "react";

export const RaeumungspositionIcon = () => {
    return (
        <>
            <span className="badge badge-outline badge-warning">
                <span className='icon-[tabler--alert-triangle] size-5 text-warning' title='Räumungshelfer'></span>
            </span>
        </>
    )
}

export const FunkIcon = () => {
    return (
        <>
            <span className="badge badge-outline badge-success">
                <span className='icon-[tabler--headset] size-5 text-green-600' title='Funk'></span>
            </span>
        </>
    )
}

export const ExtraSchichtIcon = () => {
    return (
        <>
            <span className="badge badge-outline badge-secondary">
                <span className="icon-[tabler--clock-plus] size-5" title="Extraschicht"></span>
            </span>
        </>
    )
}
export const InfoIcon = () => {
    return (
        <>
            <span className="badge badge-outline badge-info">
                <span className="icon-[tabler--info-circle] size-5" title="Info"></span>
            </span>
        </>
    )
}

export const ElderIcon = () => {
    return (
        <>
            <span className="badge badge-outline badge-secondary">
                <span className="icon-[tabler--user-heart] size-5 text-grey" title="Ältester"></span>
            </span>
        </>
    )
}

export const LanguagesIcon = () => {
    return (
        <>
            <span className="badge badge-outline badge-secondary">
                <span className="icon-[tabler--language] size-5 text-grey" title="Sprache"></span>
            </span>
        </>
    )
}

export const ChairIcon = () => {
    return (
        <>
            <span className="badge badge-outline badge-secondary">
                <span className="icon-[tabler--armchair] size-5 text-grey" title="Sitzplatz"></span>
            </span>
        </>
    )
}

export const EditIcon = () => {
    return (
        <>
            <span className="icon-[tabler--pencil] size-5" title="Sitzplatz"></span>
        </>
    )
}

export const ClipboardIcon = () => {
    return (
        <>
            <span className="icon-[tabler--clipboard-data] size-5" title="Sitzplatz"></span>
        </>
    )
}

export const TrashIcon = () => {
    return (
        <>
            <span className="icon-[tabler--trash] size-5 text-error" title="Sitzplatz"></span>
        </>
    )
}

interface TeamIconProps {
    team: string;
}

export const TeamIcon: React.FC<TeamIconProps> = ({ team }) => {
    let textColorClass: string;

    switch (team) {
        case "Rot":
            textColorClass = "text-red-500 icon-[tabler--users] size-5";
            break;
        case "Blau":
            textColorClass = "text-blue-500 icon-[tabler--users] size-5";
            break;
        case "Blau Russisch":
            textColorClass = "text-blue-500 icon-[tabler--users] size-5";
            break;
        case "Gelb":
            textColorClass = "text-yellow-500 icon-[tabler--users] size-5";
            break;
            case "Gelb Russisch":
            textColorClass = "text-yellow-500 icon-[tabler--users] size-5";
            break;
        default:
            textColorClass = "";
            break;
    }

    return (
        <>
            <span className={textColorClass} title={`Team: ${team}`}></span>
        </>
    )
}

interface TeamHeaderProps {
    teamHeader: string;
}

export const TeamHeader: React.FC<TeamHeaderProps> = ({ teamHeader }) => {
    let textColorClass: string;

    switch (teamHeader) {
        case "Rot":
            textColorClass = "text-red-500";
            break;
        case "Blau":
            textColorClass = "text-blue-500";
            break;
        case "Blau Russisch":
            textColorClass = "text-blue-500";
            break;
        case "Gelb":
            textColorClass = "text-yellow-500";
            break;
        case "Gelb Russisch":
            textColorClass = "text-yellow-500";
            break;
        default:
            textColorClass = "";
            break;
    }

    return (
        <div className="flex gap-2 items-center">
            <p className={textColorClass} title={`Team: ${teamHeader}`}>{teamHeader}</p>
            <TeamIcon team={teamHeader}/>
        </div>
    )
}

// Gefülltes Herz (Favorit)
export const HeartIcon = () => (
    <span className="icon-[tabler--heart-filled] size-6 text-red-500" title="Als Favorit markiert"></span>
);

// Umrandetes Herz (Nicht Favorit)
export const HeartIconOutline = () => (
    <span className="icon-[tabler--heart] size-6 text-white" title="Als Favorit markieren"></span>
);



