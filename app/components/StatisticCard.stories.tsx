import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { StatisticCard } from "./StatisticCard";

const meta = {
  title: "Components/StatisticCard",
  component: StatisticCard,
  tags: ["autodocs"],
  args: {
    title: "Positionen insgesamt",
    value: <span className="stat-value text-primary">12</span>,
    info: "Verteilt auf zwei Teams",
  },
} satisfies Meta<typeof StatisticCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const MehrereWerte: Story = {
  args: {
    title: "Schichten pro Team",
    value: (
      <div className="space-y-1">
        <div className="stat-value">
          <strong>Team Nord:</strong> 8
        </div>
        <div className="stat-value">
          <strong>Team Süd:</strong> 4
        </div>
      </div>
    ),
    info: undefined,
  },
};
