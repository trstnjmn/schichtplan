import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import Header from "./Header";

const meta = {
  title: "Components/Header",
  component: Header,
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component:
          "Hauptnavigation mit Rollen-Gates. Die Rolle wird über das Role-Toolbar-Global gesteuert.",
      },
    },
  },
} satisfies Meta<typeof Header>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Hauptordner: Story = {
  globals: { role: "hauptordner" },
};

export const Mitglied: Story = {
  globals: { role: "member" },
};

export const Sysadmin: Story = {
  globals: { role: "sysadmin" },
};
