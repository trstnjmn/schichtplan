import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import ImportPositionsCSVToFirebase from "./ImportPositionsCSVToFirebase";

const meta = {
  title: "Components/ImportPositionsCSVToFirebase",
  component: ImportPositionsCSVToFirebase,
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component:
          "CSV/TSV-Import für Positionen. Der eigentliche Import schreibt in Firestore und wird in Storybook nicht ausgeführt.",
      },
    },
  },
} satisfies Meta<typeof ImportPositionsCSVToFirebase>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
