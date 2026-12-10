import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import LanguageFilter from "./LanguageFilter";

const meta = {
  title: "Components/LanguageFilter",
  component: LanguageFilter,
  tags: ["autodocs"],
  args: {
    filterValue: "",
    onChange: fn(),
    showUnassigned: true,
  },
} satisfies Meta<typeof LanguageFilter>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Ausgewaehlt: Story = {
  args: {
    filterValue: "de",
  },
};

export const OhneUnzugewiesene: Story = {
  args: {
    showUnassigned: false,
  },
};
