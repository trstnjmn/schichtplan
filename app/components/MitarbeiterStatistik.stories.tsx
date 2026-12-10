import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import MitarbeiterStatistik from "./MitarbeiterStatistik";
import {
  beispielMitarbeiter,
  weitererMitarbeiter,
  beispielPosition,
  weiterePosition,
} from "../../.storybook/fixtures";

const meta = {
  title: "Components/MitarbeiterStatistik",
  component: MitarbeiterStatistik,
  tags: ["autodocs"],
  args: {
    mitarbeiterListe: [beispielMitarbeiter, weitererMitarbeiter],
    positionenListe: [beispielPosition, weiterePosition],
    teamFilter: "",
    languageFilter: "",
    offeneSchichtenProMitarbeiter: 3,
  },
} satisfies Meta<typeof MitarbeiterStatistik>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const TeamNord: Story = {
  args: { teamFilter: "Team Nord" },
};

export const SpracheDeutsch: Story = {
  args: { languageFilter: "de" },
};
