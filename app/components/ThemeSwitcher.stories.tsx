import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import ThemeSwitcher from "./ThemeSwitcher";

const meta = {
  title: "Components/ThemeSwitcher",
  component: ThemeSwitcher,
  parameters: {
    docs: {
      description: {
        component:
          "Umschalter für helles/dunkles Design. Der Modus wird über das Theme-Toolbar-Global gesteuert; der Button schreibt zusätzlich in localStorage.",
      },
    },
  },
} satisfies Meta<typeof ThemeSwitcher>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
