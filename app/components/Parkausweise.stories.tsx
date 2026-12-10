import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import Parkausweise from "./Parkausweise";
import {
  beispielMitarbeiter,
  beispielPosition,
  weiterePosition,
  weitererMitarbeiter,
} from "../../.storybook/fixtures";

const meta = {
  title: "Components/Parkausweise",
  component: Parkausweise,
  tags: ["autodocs"],
  args: {
    positionenListe: [beispielPosition, weiterePosition],
    mitarbeiterListe: [beispielMitarbeiter, weitererMitarbeiter],
    teamFilterPositionen: "",
    languageFilter: "",
    viewMode: "grid",
    onViewModeChange: fn(),
    dayFilter: null,
    searchTermPosition: "",
    searchTermMitarbeiter: "",
  },
  parameters: {
    docs: {
      description: {
        component:
          "Karten/Tabelle der Frühschichten mit Parkausweis-Status. Der Storybook-Fixture-Wert `parkausweisLimit` ist kein Zeitwert, daher erscheint der Leerzustand; Ansichtsumschalter und Admin-Aktionen bleiben sichtbar.",
      },
    },
  },
} satisfies Meta<typeof Parkausweise>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Tabellenansicht: Story = {
  args: { viewMode: "list" },
};

export const Hauptordner: Story = {
  globals: { role: "hauptordner" },
};
