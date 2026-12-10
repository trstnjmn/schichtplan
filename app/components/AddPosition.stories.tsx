import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import AddPosition from "./AddPosition";
import { beispielPosition } from "../../.storybook/fixtures";

const meta = {
  title: "Components/AddPosition",
  component: AddPosition,
  tags: ["autodocs"],
  args: {
    isOpen: true,
    onClose: fn(),
    initialPosition: null,
    onPositionAdded: fn(),
    onPositionUpdated: fn(),
    onPositionDeleted: fn(),
  },
} satisfies Meta<typeof AddPosition>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Bearbeiten: Story = {
  args: { initialPosition: beispielPosition },
};
