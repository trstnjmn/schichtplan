import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import ActivePeriodBadge from "./ActivePeriodBadge";

const meta = {
  title: "Components/ActivePeriodBadge",
  component: ActivePeriodBadge,
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component:
          "Lesende Anzeige des aktiven Zeitraums aus den App-Einstellungen. Datum und Beschriftungen folgen dem Sprach-Toolbar-Global; die Werte stammen aus dem gemockten DataProvider.",
      },
    },
  },
} satisfies Meta<typeof ActivePeriodBadge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
