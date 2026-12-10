import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import ClientTipTap from "./ClientTipTap";

const meta = {
  title: "Components/ClientTipTap",
  component: ClientTipTap,
  tags: ["autodocs"],
  args: {
    initialContent: "<p>Abteilungs-Info mit <strong>fettem</strong> Text.</p>",
    onContentChange: fn(),
    placeholder: "Hier Text eingeben …",
  },
} satisfies Meta<typeof ClientTipTap>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Leer: Story = {
  args: {
    initialContent: "",
    placeholder: "Noch keine Info hinterlegt",
  },
};
