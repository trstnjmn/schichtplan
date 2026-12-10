import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import FilterPanel from "./FilterPanel";

const meta = {
  title: "Components/FilterPanel",
  component: FilterPanel,
  tags: ["autodocs"],
  args: {
    onClearFilters: fn(),
    search: { value: "", onChange: fn(), placeholder: "Position suchen" },
    team: { value: "", onChange: fn(), showUnassigned: true },
    language: { value: "", onChange: fn(), showUnassigned: true },
    day: {
      value: "",
      onChange: fn(),
      days: [
        "Montag",
        "Dienstag",
        "Mittwoch",
        "Donnerstag",
        "Freitag",
        "Samstag",
        "Sonntag",
      ],
    },
    time: { value: "", onChange: fn() },
    checkboxes: [
      { label: "Nur Funkpositionen", checked: false, onChange: fn() },
      { label: "Nur Dauerpositionen", checked: false, onChange: fn() },
    ],
  },
} satisfies Meta<typeof FilterPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const NurSuche: Story = {
  args: {
    team: undefined,
    language: undefined,
    day: undefined,
    time: undefined,
    checkboxes: [],
  },
};

export const AktiveFilter: Story = {
  args: {
    search: { value: "Eingang", onChange: fn() },
    team: { value: "Team Nord", onChange: fn(), showUnassigned: true },
    language: { value: "de", onChange: fn(), showUnassigned: true },
    day: { value: "Montag", onChange: fn(), days: ["Montag", "Dienstag"] },
    checkboxes: [
      { label: "Nur Funkpositionen", checked: true, onChange: fn() },
      { label: "Nur Dauerpositionen", checked: false, onChange: fn() },
    ],
  },
};
