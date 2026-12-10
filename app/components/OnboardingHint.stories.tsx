import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import OnboardingHint from "./OnboardingHint";

const meta = {
  title: "Components/OnboardingHint",
  component: OnboardingHint,
  tags: ["autodocs"],
  args: {
    isAdmin: false,
    pageKey: "meine-schichten-story",
    title: "Willkommen bei Meine Schichten",
    hints: [
      "Wähle deine verfügbaren Schichten aus.",
      <span key="funk">Funkdienste sind mit einem Funk-Symbol markiert.</span>,
      <span key="sitzplatz">
        Sitzplätze sind mit einem Stuhl-Symbol markiert.
      </span>,
    ],
  },
  parameters: {
    docs: {
      description: {
        component:
          "Einblendbarer Hinweis für nicht-administrative Nutzer. `isAdmin: true` blendet die Karte aus; der Dismiss-Status wird pro `pageKey` im localStorage gespeichert.",
      },
    },
  },
} satisfies Meta<typeof OnboardingHint>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Hauptordner: Story = {
  globals: { role: "hauptordner" },
  args: { pageKey: "meine-schichten-hauptordner-story" },
};
