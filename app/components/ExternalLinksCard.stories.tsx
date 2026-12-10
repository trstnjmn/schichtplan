import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import ExternalLinksCard from "./ExternalLinksCard";

const meta = {
  title: "Components/ExternalLinksCard",
  component: ExternalLinksCard,
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component:
          "Externe Links der Abteilung aus den Settings. Das Speichern schreibt in Firestore und wird in Storybook nicht ausgeführt.",
      },
    },
  },
} satisfies Meta<typeof ExternalLinksCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
