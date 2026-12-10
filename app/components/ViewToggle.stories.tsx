import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import ViewToggle from "./ViewToggle";

const meta = {
  title: "Components/ViewToggle",
  component: ViewToggle,
  tags: ["autodocs"],
  args: {
    viewMode: "grid",
    onChange: fn(),
  },
} satisfies Meta<typeof ViewToggle>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Listenansicht: Story = {
  args: { viewMode: "list" },
};
