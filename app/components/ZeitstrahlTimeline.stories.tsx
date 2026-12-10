import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import { TimelineBar, type ShiftItem } from "./ZeitstrahlTimeline";
import {
  beispielMitarbeiter,
  beispielPosition,
} from "../../.storybook/fixtures";

/** Ersetzt den i18n-Translator für die Tooltip-Texte der Timeline. */
const translate = (key: string): string => {
  const labels: Record<string, string> = {
    "myShifts.teamLabel": "Team",
    "myShifts.languageSector": "Sprachbereich",
    "myShifts.mitarbeiterLabel": "Mitarbeiter",
    "myShifts.longShift": "Dauerposition",
    "filter.funk": "Funk",
    "common.open": "Offen",
  };
  return labels[key] ?? key;
};

const zugewieseneSchicht: ShiftItem = {
  positionsId: beispielPosition.positionsId ?? "position-1",
  positionName: beispielPosition.position,
  team: beispielPosition.team,
  language: beispielPosition.language,
  funk: beispielPosition.funk,
  sitzplatz: beispielPosition.sitzplatz,
  day: "Montag",
  timeSlotKey: "Montag-0",
  von: "09:00",
  bis: "12:00",
  vonMin: 540,
  bisMin: 720,
  mitarbeiterId: beispielMitarbeiter.mitarbeiterId ?? "",
  mitarbeiterName: beispielMitarbeiter.name,
};

const meta = {
  title: "Components/ZeitstrahlTimeline",
  component: TimelineBar,
  tags: ["autodocs"],
  args: {
    item: zugewieseneSchicht,
    activeItemKeys: "",
    startMin: 480,
    totalMin: 480,
    teamColor: "#2563eb",
    favoriteMitarbeiterId: "",
    t: translate,
    onBlockClick: fn(),
  },
  render: (args) => (
    <div className="relative h-14 w-full border border-base-300 bg-base-100">
      <TimelineBar {...args} />
    </div>
  ),
} satisfies Meta<typeof TimelineBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const OffeneSchicht: Story = {
  args: {
    item: {
      ...zugewieseneSchicht,
      mitarbeiterId: "",
      mitarbeiterName: null,
      positionName: "Parkplatz",
      von: "14:00",
      bis: "18:00",
      vonMin: 840,
      bisMin: 1080,
      sitzplatz: true,
      timeSlotKey: "Samstag-0",
      day: "Samstag",
    },
  },
};

export const AktivUndFavorit: Story = {
  args: {
    activeItemKeys: "position-1-Montag-0",
    favoriteMitarbeiterId: "mitarbeiter-1",
  },
};
