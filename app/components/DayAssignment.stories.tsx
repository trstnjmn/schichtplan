import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import DayAssignment from "./DayAssignment";
import {
  beispielMitarbeiter,
  beispielPosition,
  beispielSchichten,
  weiterePosition,
  weitererMitarbeiter,
} from "../../.storybook/fixtures";

const meta = {
  title: "Components/DayAssignment",
  component: DayAssignment,
  tags: ["autodocs"],
  args: {
    mitarbeiter: beispielMitarbeiter,
    day: "Montag",
    availablePositions: [
      {
        position: beispielPosition,
        timeSlotKey: "Montag-0",
        timeSlot: beispielSchichten[0].timeSlots[0],
      },
      {
        position: beispielPosition,
        timeSlotKey: "Montag-1",
        timeSlot: beispielSchichten[0].timeSlots[1],
        assignedTo: weitererMitarbeiter.name,
      },
      {
        position: weiterePosition,
        timeSlotKey: "Montag-0",
        timeSlot: beispielSchichten[0].timeSlots[0],
      },
    ],
    currentAssignment: {
      position: beispielPosition,
      timeSlotKey: "Montag-0",
      text: "Eingangsbereich (09:00 - 12:00)",
    },
    onChange: fn(),
    allPositions: [beispielPosition, weiterePosition],
  },
} satisfies Meta<typeof DayAssignment>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const OhneZuweisung: Story = {
  args: {
    currentAssignment: null,
    availablePositions: [
      {
        position: beispielPosition,
        timeSlotKey: "Montag-0",
        timeSlot: beispielSchichten[0].timeSlots[0],
      },
      {
        position: weiterePosition,
        timeSlotKey: "Montag-0",
        timeSlot: beispielSchichten[0].timeSlots[0],
      },
    ],
  },
};
