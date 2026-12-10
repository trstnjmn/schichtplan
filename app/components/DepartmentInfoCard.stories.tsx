import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import DepartmentInfoCard from "./DepartmentInfoCard";

const meta = {
  title: "Components/DepartmentInfoCard",
  component: DepartmentInfoCard,
  tags: ["autodocs"],
} satisfies Meta<typeof DepartmentInfoCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
