import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import Tiptap from "./TipTap";

const meta = {
  title: "Components/TipTap",
  component: Tiptap,
  tags: ["autodocs"],
  args: {
    initialContent: "<p>Beispieltext für den Editor.</p>",
    onContentChange: fn(),
    placeholder: "Text eingeben …",
  },
} satisfies Meta<typeof Tiptap>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const FormatierterInhalt: Story = {
  args: {
    initialContent:
      "<p><strong>Abteilungs-Info</strong></p><ul><li>Eingang besetzen</li><li>Parkausweise prüfen</li></ul>",
  },
};

export const LeererEditor: Story = {
  args: { initialContent: "" },
};
