import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import LogoutButton from "./LogoutButton";

const meta = {
  title: "App/LogoutButton",
  component: LogoutButton,
  tags: ["autodocs"],
  args: { onLogout: fn() },
  parameters: {
    docs: {
      description: {
        component:
          "Der Button ruft onLogout auf und führt anschließend den echten Logout inklusive Reload auf / aus. onLogout ist mit fn() gemockt, damit der Aufruf im Actions-Panel sichtbar ist.",
      },
    },
  },
} satisfies Meta<typeof LogoutButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
