import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { TimelineHourLabels, TimelineGridLines } from "./TimelineAxis";

const meta = {
  title: "Components/TimelineAxis",
  component: TimelineHourLabels,
  tags: ["autodocs"],
  args: {
    hourTicks: [480, 540, 600, 660, 720],
    startMin: 480,
    totalMin: 240,
  },
  render: (args) => (
    <div className="relative mt-12 h-12 w-full border-b border-base-300 bg-base-100">
      <TimelineHourLabels {...args} />
    </div>
  ),
} satisfies Meta<typeof TimelineHourLabels>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Stundenlinien: Story = {
  render: (args) => (
    <div className="relative h-24 w-full border border-base-300 bg-base-100">
      <TimelineGridLines {...args} />
    </div>
  ),
};

export const EigeneBeschriftung: Story = {
  args: {
    labelClassName: "text-xs font-semibold text-primary whitespace-nowrap",
    hourTicks: [540, 600, 660],
    totalMin: 120,
  },
};
