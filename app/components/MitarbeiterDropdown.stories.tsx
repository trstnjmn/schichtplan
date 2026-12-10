import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import MitarbeiterDropdown from "./MitarbeiterDropdown";
import {
  beispielMitarbeiter,
  weitererMitarbeiter,
} from "../../.storybook/fixtures";

const meta = {
  title: "Components/MitarbeiterDropdown",
  component: MitarbeiterDropdown,
  tags: ["autodocs"],
  args: {
    mitarbeiterListe: [beispielMitarbeiter, weitererMitarbeiter],
    value: beispielMitarbeiter.mitarbeiterId ?? "",
    onChange: fn(),
  },
} satisfies Meta<typeof MitarbeiterDropdown>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const KeineAuswahl: Story = {
  args: {
    value: "",
  },
};

export const LeereListe: Story = {
  args: {
    mitarbeiterListe: [],
    value: "",
  },
};
