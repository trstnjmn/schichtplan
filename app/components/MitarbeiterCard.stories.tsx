import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import MitarbeiterListe from "./MitarbeiterCard";
import {
  beispielMitarbeiter,
  weitererMitarbeiter,
} from "../../.storybook/fixtures";

// Default-Export der Datei ist MitarbeiterListe; sie rendert die Karten.
const meta = {
  title: "Components/MitarbeiterCard",
  component: MitarbeiterListe,
  tags: ["autodocs"],
  args: {
    mitarbeiter: [beispielMitarbeiter, weitererMitarbeiter],
    handleEdit: fn(),
    handleDelete: fn(async () => {}),
  },
} satisfies Meta<typeof MitarbeiterListe>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const LeereListe: Story = {
  args: {
    mitarbeiter: [],
  },
};
