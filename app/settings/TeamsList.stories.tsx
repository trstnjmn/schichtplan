import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import TeamsList from "./TeamsList";

const meta = {
  title: "App/TeamsList",
  component: TeamsList,
  tags: ["autodocs"],
  args: { limited: false },
  parameters: {
    docs: {
      description: {
        component:
          "Die Teams kommen aus dem zentralen DataProvider (Mock: beispielTeams aus .storybook/fixtures). Die Rollen-Gates werden über das role-Toolbar-Global und den limited-Arg simuliert.",
      },
    },
  },
} satisfies Meta<typeof TeamsList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** Hauptordner dürfen nur Info und Links der Teams bearbeiten. */
export const Limited: Story = {
  args: { limited: true },
  globals: { role: "hauptordner" },
};
