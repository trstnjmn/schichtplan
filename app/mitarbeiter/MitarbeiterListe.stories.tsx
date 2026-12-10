import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import MitarbeiterListe from "./MitarbeiterListe";
import {
  beispielMitarbeiter,
  weitererMitarbeiter,
} from "../../.storybook/fixtures";

const meta = {
  title: "App/MitarbeiterListe",
  component: MitarbeiterListe,
  tags: ["autodocs"],
  args: {
    mitarbeiter: [beispielMitarbeiter, weitererMitarbeiter],
    handleEdit: fn(),
    handleDelete: fn(async () => {}),
    viewMode: "grid",
    readOnly: false,
  },
} satisfies Meta<typeof MitarbeiterListe>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const ListView: Story = {
  args: { viewMode: "list" },
};

/** Hauptordner sehen dieselbe Liste, aber keine Bearbeiten-/Löschen-Aktionen. */
export const ReadOnly: Story = {
  args: { readOnly: true },
  globals: { role: "hauptordner" },
};
