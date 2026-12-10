import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import RichTextContent from "./RichTextContent";
import { beispielSettings } from "../../.storybook/fixtures";

const meta = {
  title: "Components/RichTextContent",
  component: RichTextContent,
  tags: ["autodocs"],
  args: {
    content: beispielSettings.info ?? "<p>Beispieltext</p>",
  },
} satisfies Meta<typeof RichTextContent>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const FormatierterText: Story = {
  args: {
    content:
      "<p><strong>Wichtiger Hinweis:</strong> Bitte die Schichten prüfen.</p><ul><li>Montag: 09:00–12:00</li><li>Samstag: 14:00–18:00</li></ul>",
  },
};

export const LeererInhalt: Story = {
  args: { content: "" },
};
