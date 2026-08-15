import React from "react";

export const RaeumungspositionIcon = () => {
  return (
    <>
      <span
        className="icon-[tabler--alert-triangle] size-5 text-warning"
        title="Räumungshelfer"
      ></span>
    </>
  );
};

export const FunkIcon = () => {
  return (
    <>
      <span
        className="icon-[tabler--headset] size-5 text-success"
        title="Funk"
      ></span>
    </>
  );
};

export const ExtraSchichtIcon = () => {
  return (
    <>
      <span
        className="icon-[tabler--clock-plus] size-5"
        title="Extraschicht"
      ></span>
    </>
  );
};
export const InfoIcon = () => {
  return (
    <>
      <span className="icon-[tabler--info-circle] size-5" title="Info"></span>
    </>
  );
};

export const ElderIcon = () => {
  return (
    <>
      <span
        className="icon-[tabler--user-heart] size-5 text-primary"
        title="Ältester"
      ></span>
    </>
  );
};

export const LanguagesIcon = () => {
  return (
    <>
      <span
        className="icon-[tabler--language] size-5 text-grey"
        title="Andere Sprache"
      ></span>
    </>
  );
};

export const ChairIcon = () => {
  return (
    <>
      <span
        className="icon-[tabler--armchair] size-5 text-grey"
        title="Sitzplatz"
      ></span>
    </>
  );
};

export const EditIcon = () => {
  return (
    <>
      <span className="icon-[tabler--pencil] size-5" title="Bearbeiten"></span>
    </>
  );
};

export const ClipboardIcon = () => {
  return (
    <>
      <span
        className="icon-[tabler--clipboard-data] size-5"
        title="Kopieren"
      ></span>
    </>
  );
};

export const TrashIcon = () => {
  return (
    <>
      <span className="icon-[tabler--trash] size-5" title="Löschen"></span>
    </>
  );
};
export const PlusIcon = () => {
  return (
    <>
      <span
        className="icon-[tabler--plus] size-5 p-0"
        title="Hinzufügen"
      ></span>
    </>
  );
};

export const PrintIcon = () => {
  return (
    <>
      <span
        className="icon-[tabler--printer] size-5"
        title="Drucken / PDF exportieren"
      ></span>
    </>
  );
};

export const ExportIcon = () => {
  return (
    <>
      <span
        className="icon-[tabler--file-export] size-5"
        title="Als eine große Seite exportieren"
      ></span>
    </>
  );
};

export const HeartIcon = () => (
  <span
    className="icon-[tabler--heart-filled] size-6 text-red-500"
    title="Als Favorit markiert"
  ></span>
);

export const HeartIconOutline = () => (
  <span
    className="icon-[tabler--heart] size-6 text-white"
    title="Als Favorit markieren"
  ></span>
);

interface TeamHeaderProps {
  teamHeader: string;
  color?: string;
}

export const TeamHeader: React.FC<TeamHeaderProps> = ({
  teamHeader,
  color,
}) => {
  return (
    <p title={`Team: ${teamHeader}`}>
      Team:{" "}
      <span
        style={{
          color: color || "#000000",
        }}
      >
        {teamHeader}
      </span>
    </p>
  );
};
