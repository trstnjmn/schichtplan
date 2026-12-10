import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import PublicShell from "./PublicShell";

const meta = {
  title: "Components/PublicShell",
  component: PublicShell,
  tags: ["autodocs"],
  args: {
    children: "Beispielinhalt der öffentlichen Seite.",
  },
} satisfies Meta<typeof PublicShell>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const MitSeiteninhalt: Story = {
  args: {
    children: (
      <div className="mx-auto max-w-2xl space-y-2">
        <h1 className="text-2xl font-bold">Schichtplan</h1>
        <p>Aktuelle Schichten und Informationen für alle Mitarbeitenden.</p>
      </div>
    ),
  },
};
