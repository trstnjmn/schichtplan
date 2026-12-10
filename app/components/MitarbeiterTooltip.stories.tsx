import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import MitarbeiterTooltip from "./MitarbeiterTooltip";
import {
  beispielAssignment,
  beispielMitarbeiter,
  beispielPosition,
  weiterePosition,
  weitererMitarbeiter,
} from "../../.storybook/fixtures";

const positionId = beispielPosition.positionsId!;
const weitererId = weitererMitarbeiter.mitarbeiterId!;

const meta = {
  title: "Components/MitarbeiterTooltip",
  component: MitarbeiterTooltip,
  tags: ["autodocs"],
  args: {
    mitarbeiter: beispielMitarbeiter,
    positions: [beispielPosition, weiterePosition],
    assignments: {
      [positionId]: {
        "Montag-0": beispielAssignment,
        "Samstag-0": { mitarbeiterId: weitererId },
      },
    },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Tooltip mit Verfügbarkeit, Team/Sprachen und zugewiesenen Schichten eines Mitarbeiters. Ohne passenden Eintrag in `assignments` greift die Komponente auf `position.assignments` zurück.",
      },
    },
  },
} satisfies Meta<typeof MitarbeiterTooltip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const OhneZuweisungen: Story = {
  args: {
    assignments: {},
    positions: [
      { ...beispielPosition, assignments: {} },
      { ...weiterePosition, assignments: {} },
    ],
  },
};

export const WeitererMitarbeiter: Story = {
  args: { mitarbeiter: weitererMitarbeiter },
};
