import type { ComponentProps } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import { useI18n } from "@/app/lib/i18n";
import { TimelineSlots, type OpenSlotState } from "./PlanningTimelineParts";
import {
  beispielAssignment,
  beispielMitarbeiter,
  beispielPosition,
  beispielSchichten,
  weitererMitarbeiter,
} from "../../.storybook/fixtures";

/** Verbindet die `t`-Prop mit dem i18n-Context aus dem Storybook-Decorator. */
function TimelineSlotsMitI18n(props: ComponentProps<typeof TimelineSlots>) {
  const { t } = useI18n();
  return <TimelineSlots {...props} t={t} />;
}

const geoeffneterSlot: OpenSlotState = {
  positionsId: "position-1",
  timeSlotKey: "Montag-1",
  day: "Montag",
};

const meta = {
  title: "Components/PlanningTimelineParts",
  component: TimelineSlots,
  tags: ["autodocs"],
  args: {
    day: "Montag",
    position: beispielPosition,
    tag: beispielSchichten[0],
    positionAssignments: {
      "Montag-0": beispielAssignment,
      "Samstag-0": { mitarbeiterId: weitererMitarbeiter.mitarbeiterId! },
    },
    mitarbeiterNameMap: {
      [beispielMitarbeiter.mitarbeiterId!]: beispielMitarbeiter.name,
      [weitererMitarbeiter.mitarbeiterId!]: weitererMitarbeiter.name,
    },
    mitarbeiterSchichtenProTag: {
      [`${beispielMitarbeiter.mitarbeiterId}-Montag`]: 2,
    },
    teamColor: "#2563eb",
    activeSlotKeys: "Montag-1",
    openSlot: null,
    startMin: 8 * 60,
    totalMin: 8 * 60,
    slotRefs: { current: {} },
    t: (key: string) => key,
    onToggleSlotDropdown: fn(),
  },
  render: (args) => (
    <div className="relative h-16 rounded-md border border-base-300 bg-base-100">
      <TimelineSlotsMitI18n {...args} />
    </div>
  ),
  parameters: {
    docs: {
      description: {
        component:
          "Schichtblöcke der Zeitleiste in der Schichtplanung. `activeSlotKeys` markiert aktive Schichten grün, `openSlot` klappt das Zuweisungs-Dropdown auf, und `onToggleSlotDropdown` ist ein Storybook-Spy.",
      },
    },
  },
} satisfies Meta<typeof TimelineSlots>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const DropdownOffen: Story = {
  args: { openSlot: geoeffneterSlot },
};

export const AllesOffen: Story = {
  args: {
    positionAssignments: {},
    activeSlotKeys: "",
    mitarbeiterSchichtenProTag: {},
  },
};
