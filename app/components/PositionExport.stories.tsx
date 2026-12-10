import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import PositionExport from "./PositionExport";
import { beispielPosition, weiterePosition } from "../../.storybook/fixtures";

const meta = {
  title: "Components/PositionExport",
  component: PositionExport,
  tags: ["autodocs"],
  args: {
    positionenListe: [beispielPosition, weiterePosition],
  },
  parameters: {
    docs: {
      description: {
        component:
          "Export-Karte für Positionsdaten als TSV. Ohne übergebene Positionen ist die Schaltfläche deaktiviert; der eigentliche Download wird in Stories nicht ausgelöst.",
      },
    },
  },
} satisfies Meta<typeof PositionExport>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const OhnePositionen: Story = {
  args: { positionenListe: [] },
};
