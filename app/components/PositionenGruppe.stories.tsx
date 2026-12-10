import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import PositionenGruppe from "./PositionenGruppe";
import {
  beispielMitarbeiter,
  beispielPosition,
  weiterePosition,
  weitererMitarbeiter,
} from "../../.storybook/fixtures";

const meta = {
  title: "Components/PositionenGruppe",
  component: PositionenGruppe,
  tags: ["autodocs"],
  args: {
    mitarbeiterListe: [beispielMitarbeiter, weitererMitarbeiter],
    positionenListe: [beispielPosition, weiterePosition],
    teamFilterPositionen: "",
    type: "all",
    viewMode: "grid",
  },
  parameters: {
    docs: {
      description: {
        component:
          "Gruppierte Positionskarten oder sortierbare Tabelle der Schichten. `type` steuert, ob alle, offene oder zugewiesene Schichten gezeigt werden; Zuweisungen kommen aus den Fixtures.",
      },
    },
  },
} satisfies Meta<typeof PositionenGruppe>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const OffeneSchichten: Story = {
  args: { type: "unassigned" },
};

export const Tabellenansicht: Story = {
  args: { type: "all", viewMode: "list" },
};
