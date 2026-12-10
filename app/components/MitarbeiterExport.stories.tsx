import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import MitarbeiterExport from "./MitarbeiterExport";
import {
  beispielMitarbeiter,
  weitererMitarbeiter,
} from "../../.storybook/fixtures";

const meta = {
  title: "Components/MitarbeiterExport",
  component: MitarbeiterExport,
  tags: ["autodocs"],
  args: {
    mitarbeiterListe: [beispielMitarbeiter, weitererMitarbeiter],
  },
} satisfies Meta<typeof MitarbeiterExport>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const LeereListe: Story = {
  args: { mitarbeiterListe: [] },
};
