import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import BackupRestore from "./BackupRestore";

const meta = {
  title: "Components/BackupRestore",
  component: BackupRestore,
  tags: ["autodocs"],
} satisfies Meta<typeof BackupRestore>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
