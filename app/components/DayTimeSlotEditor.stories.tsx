import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import DayTimeSlotEditor from "./DayTimeSlotEditor";
import { beispielSchichten } from "../../.storybook/fixtures";

const meta = {
  title: "Components/DayTimeSlotEditor",
  component: DayTimeSlotEditor,
  tags: ["autodocs"],
  args: {
    dayWithTimeSlots: beispielSchichten[0],
    onUpdate: fn(),
    onRemove: fn(),
  },
} satisfies Meta<typeof DayTimeSlotEditor>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const EinZeitfenster: Story = {
  args: { dayWithTimeSlots: beispielSchichten[1] },
};

export const OhneZeitfenster: Story = {
  args: { dayWithTimeSlots: { tag: "Freitag", timeSlots: [] } },
};
