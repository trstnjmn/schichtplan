import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import MitarbeiterZuweisungen from "./MitarbeiterZuweisungen";
import {
  beispielMitarbeiter,
  beispielPosition,
  weiterePosition,
  weitererMitarbeiter,
} from "../../.storybook/fixtures";

const positionId = beispielPosition.positionsId!;
const mitarbeiterId = beispielMitarbeiter.mitarbeiterId!;
const weitererId = weitererMitarbeiter.mitarbeiterId!;

const meta = {
  title: "Components/MitarbeiterZuweisungen",
  component: MitarbeiterZuweisungen,
  tags: ["autodocs"],
  args: {
    mitarbeiterListe: [beispielMitarbeiter, weitererMitarbeiter],
    positionen: [beispielPosition, weiterePosition],
    assignments: {
      [positionId]: {
        "Montag-0": mitarbeiterId,
        "Samstag-0": weitererId,
      },
    },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Karten pro Mitarbeiter mit den zugehörigen Schichten. `assignments` bildet Positions-ID und Zeit-Slot-Schlüssel auf Mitarbeiter-IDs ab und wird für die Anzeige invertiert.",
      },
    },
  },
} satisfies Meta<typeof MitarbeiterZuweisungen>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const OhneZuweisungen: Story = {
  args: { assignments: {} },
};

export const OhneMitarbeiter: Story = {
  args: { mitarbeiterListe: [] },
};
