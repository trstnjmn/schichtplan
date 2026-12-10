import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import PublicLanding from "./PublicLanding";

const meta = {
  title: "Components/PublicLanding",
  component: PublicLanding,
  tags: ["autodocs"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "Öffentliche Startseite mit Hero, Funktionskarten und Anfrage-Abschnitt. Alle Texte kommen aus den i18n-Messages und reagieren auf den Sprach-Toolbar-Global.",
      },
    },
  },
} satisfies Meta<typeof PublicLanding>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
