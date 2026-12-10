import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import OnboardingModal from "./OnboardingModal";

const meta = {
  title: "Components/OnboardingModal",
  component: OnboardingModal,
  tags: ["autodocs"],
  args: {
    isOpen: true,
    onClose: fn(),
  },
  parameters: {
    docs: {
      description: {
        component:
          "Willkommens-Dialog mit Bedienhinweisen. Escape, ein Klick auf den Hintergrund und der Schließen-Button rufen `onClose` auf und setzen den Dismiss-Key im localStorage.",
      },
    },
  },
} satisfies Meta<typeof OnboardingModal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Hauptordner: Story = {
  globals: { role: "hauptordner" },
};
