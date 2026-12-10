import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import AddTeam from "./AddTeam";
import { beispielTeams } from "../../.storybook/fixtures";

const meta = {
  title: "Components/AddTeam",
  component: AddTeam,
  tags: ["autodocs"],
  args: {
    isOpen: true,
    onClose: fn(),
    onTeamAdded: fn(),
    onTeamUpdated: fn(),
  },
} satisfies Meta<typeof AddTeam>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Bearbeiten: Story = {
  args: { initialData: beispielTeams[0] },
};

export const NurInfoFuerHauptordner: Story = {
  args: { initialData: beispielTeams[0], limited: true },
  globals: { role: "hauptordner" },
};
