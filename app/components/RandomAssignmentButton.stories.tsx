import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import RandomAssignmentButton from "./RandomAssignmentButton";
import {
  beispielMitarbeiter,
  weitererMitarbeiter,
  beispielPosition,
  weiterePosition,
} from "../../.storybook/fixtures";

const meta = {
  title: "Components/RandomAssignmentButton",
  component: RandomAssignmentButton,
  tags: ["autodocs"],
  args: {
    positionen: [beispielPosition, weiterePosition],
    mitarbeiterListe: [beispielMitarbeiter, weitererMitarbeiter],
    assignments: { "position-1": beispielPosition.assignments ?? {} },
    setAssignmentsAction: fn(),
    handleOpenAlertModalAction: fn(),
  },
} satisfies Meta<typeof RandomAssignmentButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const MitSprachfilter: Story = {
  args: { languageFilter: "de" },
};

export const OhneZuweisungen: Story = {
  args: { assignments: {} },
};
