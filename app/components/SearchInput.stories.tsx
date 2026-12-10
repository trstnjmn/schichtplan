import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import SearchInput from "./SearchInput";

const meta = {
  title: "Components/SearchInput",
  component: SearchInput,
  tags: ["autodocs"],
  args: {
    searchTerm: "",
    setSearchTerm: fn(),
    placeholder: "Mitarbeiter suchen",
    id: "mitarbeiterSuche",
  },
} satisfies Meta<typeof SearchInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const MitSuchbegriff: Story = {
  args: { searchTerm: "Maria", placeholder: "Name suchen" },
};
