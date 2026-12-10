import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import OffeneSchichtenKarten from "./OffeneSchichtenKarten";
import { beispielPosition, weiterePosition } from "../../.storybook/fixtures";

const meta = {
  title: "Components/OffeneSchichtenKarten",
  component: OffeneSchichtenKarten,
  tags: ["autodocs"],
  args: {
    positionenListe: [beispielPosition, weiterePosition],
    team: "Team Nord",
  },
  parameters: {
    docs: {
      description: {
        component:
          "Karten aller nicht zugewiesenen Schichten eines Teams. Die Fixtures enthalten für Team Nord eine offene Dienstag-Schicht und für Team Süd drei offene Schichten.",
      },
    },
  },
} satisfies Meta<typeof OffeneSchichtenKarten>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const TeamSued: Story = {
  args: { team: "Team Süd" },
};

export const KeineOffenenSchichten: Story = {
  args: { team: "Team West" },
};
