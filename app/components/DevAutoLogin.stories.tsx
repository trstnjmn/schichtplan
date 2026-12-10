import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import DevAutoLogin from "./DevAutoLogin";

const meta = {
  title: "Components/DevAutoLogin",
  component: DevAutoLogin,
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component:
          "Headless-Komponente für den Auto-Login mit Dev-Konten. Sie rendert bewusst nichts und ist nur bei NEXT_PUBLIC_DEV_MODE=true auf localhost aktiv.",
      },
    },
  },
} satisfies Meta<typeof DevAutoLogin>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
