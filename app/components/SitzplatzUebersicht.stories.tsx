import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import SitzplatzUebersicht from "./SitzplatzUebersicht";
import {
  beispielMitarbeiter,
  weitererMitarbeiter,
  beispielPosition,
  weiterePosition,
  beispielAssignment,
} from "../../.storybook/fixtures";

const dauerpositionMitZuweisung = {
  ...weiterePosition,
  assignments: { "Montag-0": beispielAssignment },
};

const meta = {
  title: "Components/SitzplatzUebersicht",
  component: SitzplatzUebersicht,
  tags: ["autodocs"],
  args: {
    positionenListe: [beispielPosition, dauerpositionMitZuweisung],
    mitarbeiterListe: [beispielMitarbeiter, weitererMitarbeiter],
    teamFilterPositionen: "",
  },
} satisfies Meta<typeof SitzplatzUebersicht>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const TeamSued: Story = {
  args: { teamFilterPositionen: "Team Süd" },
};

export const KeineDauerpositionen: Story = {
  args: { positionenListe: [beispielPosition] },
};
