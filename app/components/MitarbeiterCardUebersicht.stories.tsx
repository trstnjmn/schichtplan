import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import MitarbeiterCardUebersicht from "./MitarbeiterCardUebersicht";
import {
  beispielMitarbeiter,
  beispielPosition,
  beispielTeams,
  weiterePosition,
} from "../../.storybook/fixtures";

const meta = {
  title: "Components/MitarbeiterCardUebersicht",
  component: MitarbeiterCardUebersicht,
  tags: ["autodocs"],
  args: {
    mitarbeiter: beispielMitarbeiter,
    positionenListe: [beispielPosition],
    isFavorite: true,
    onToggleFavorite: fn(),
    teams: beispielTeams,
    isAdmin: true,
    currentTime: new Date("2026-12-10T09:30:00"),
    activeTimeSlotKeys: "Montag-0",
  },
} satisfies Meta<typeof MitarbeiterCardUebersicht>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const NichtFavorit: Story = {
  args: {
    isFavorite: false,
    isAdmin: false,
  },
};

export const KeineZuweisungen: Story = {
  args: {
    positionenListe: [weiterePosition],
  },
};
