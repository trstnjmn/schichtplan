import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import ShiftDivisionEditor from "./ShiftDivisionEditor";
import { beispielSchichten } from "../../.storybook/fixtures";

const meta = {
  title: "Components/ShiftDivisionEditor",
  component: ShiftDivisionEditor,
  tags: ["autodocs"],
  args: {
    dayWithTimeSlots: {
      ...beispielSchichten[0],
      von: "09:00",
      bis: "15:00",
      teile: 2,
    },
    onUpdate: fn(),
    onRemove: fn(),
  },
} satisfies Meta<typeof ShiftDivisionEditor>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const EineSchicht: Story = {
  args: {
    dayWithTimeSlots: {
      ...beispielSchichten[1],
      von: "10:00",
      bis: "13:00",
      teile: 1,
    },
  },
};

export const OhneZeitfenster: Story = {
  args: {
    dayWithTimeSlots: {
      tag: "Freitag",
      timeSlots: [],
      von: "",
      bis: "",
      teile: 1,
    },
  },
};
