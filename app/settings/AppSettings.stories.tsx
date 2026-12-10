import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import AppSettings from "./AppSettings";

const meta = {
  title: "App/AppSettings",
  component: AppSettings,
  tags: ["autodocs"],
  args: {},
  parameters: {
    docs: {
      description: {
        component:
          "Die Einstellungen werden aus dem DataProvider gelesen (Mock: beispielSettings aus .storybook/fixtures). Änderungen im Story schreiben nicht in Firestore; der Auto-Save läuft hier ins Leere.",
      },
    },
  },
} satisfies Meta<typeof AppSettings>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
