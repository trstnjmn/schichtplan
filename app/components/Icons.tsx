import React from "react";

export const FunkIcon = () => {
  return (
    <>
      <span
        className="icon-[tabler--headset] size-6 text-success"
        title="Funk"
      ></span>
    </>
  );
};

export const ExtraSchichtIcon = () => {
  return (
    <>
      <span
        className="icon-[tabler--clock-plus] size-6"
        title="Extraschicht"
      ></span>
    </>
  );
};
export const InfoIcon = () => {
  return (
    <>
      <span className="icon-[tabler--info-circle] size-6" title="Info"></span>
    </>
  );
};

export const LanguagesIcon = () => {
  return (
    <>
      <span
        className="icon-[tabler--language] size-6 text-muted"
        title="Andere Sprache"
      ></span>
    </>
  );
};

export const ChairIcon = () => {
  return (
    <>
      <span
        className="icon-[tabler--armchair] size-6 text-muted"
        title="Dauerposition"
      ></span>
    </>
  );
};

export const EditIcon = () => {
  return (
    <>
      <span className="icon-[tabler--pencil] size-6" title="Bearbeiten"></span>
    </>
  );
};

export const ClipboardIcon = () => {
  return (
    <>
      <span
        className="icon-[tabler--clipboard-data] size-6"
        title="Kopieren"
      ></span>
    </>
  );
};

export const TrashIcon = () => {
  return (
    <>
      <span className="icon-[tabler--trash] size-6" title="Löschen"></span>
    </>
  );
};
export const PlusIcon = () => {
  return (
    <>
      <span
        className="icon-[tabler--plus] size-6 p-0"
        title="Hinzufügen"
      ></span>
    </>
  );
};

export const PrintIcon = () => {
  return (
    <>
      <span
        className="icon-[tabler--printer] size-6"
        title="Drucken / PDF exportieren"
      ></span>
    </>
  );
};

export const ExportIcon = () => {
  return (
    <>
      <span
        className="icon-[tabler--file-export] size-6"
        title="Als eine große Seite exportieren"
      ></span>
    </>
  );
};

export const HeartIcon = () => (
  <span
    className="icon-[tabler--heart-filled] size-6 text-error"
    title="Als Favorit markiert"
  ></span>
);

export const HeartIconOutline = () => (
  <span
    className="icon-[tabler--heart] size-6 text-base-content"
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
    <p title={`Team: ${teamHeader}`} className="flex items-center gap-1">
      Team:{" "}
      <span
        aria-hidden="true"
        className="inline-block size-3 shrink-0 rounded-full"
        style={{ backgroundColor: color || "var(--color-base-content)" }}
      />
      <span className="font-semibold text-base-content">{teamHeader}</span>
    </p>
  );
};
