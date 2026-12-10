import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import ClearFilterButton from "./ClearFilterButton";

const meta = {
  title: "Components/ClearFilterButton",
  component: ClearFilterButton,
  tags: ["autodocs"],
  args: {
    onClick: fn(),
  },
} satisfies Meta<typeof ClearFilterButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const MitEigenemTitel: Story = {
  args: { title: "Alle Filter löschen" },
};
