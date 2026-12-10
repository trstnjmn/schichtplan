import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import TeamFilter from "./TeamFilter";

const meta = {
  title: "Components/TeamFilter",
  component: TeamFilter,
  tags: ["autodocs"],
  args: {
    filterValue: "",
    onChange: fn(),
    showUnassigned: false,
  },
} satisfies Meta<typeof TeamFilter>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const MitTeamAuswahl: Story = {
  args: { filterValue: "Team Nord" },
};

export const MitNichtZugeordneten: Story = {
  args: { showUnassigned: true },
};
