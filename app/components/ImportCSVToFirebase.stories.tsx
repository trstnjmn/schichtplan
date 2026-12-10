import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import ImportCSVToFirebase from "./ImportCSVToFirebase";

const meta = {
  title: "Components/ImportCSVToFirebase",
  component: ImportCSVToFirebase,
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component:
          "CSV/TSV-Import für Mitarbeiter. Der eigentliche Import schreibt in Firestore und wird in Storybook nicht ausgeführt.",
      },
    },
  },
} satisfies Meta<typeof ImportCSVToFirebase>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
