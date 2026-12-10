import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import MeineSchichtenBadges from "./MeineSchichtenBadges";

const meta = {
  title: "Components/MeineSchichtenBadges",
  component: MeineSchichtenBadges,
  tags: ["autodocs"],
  args: {
    sitzplatz: true,
    funk: true,
    hasOpenEnd: false,
    isFirstShiftOfDay: true,
    isLastShiftOfDay: false,
    isLastOnPosition: true,
    hasParkausweis: true,
  },
} satisfies Meta<typeof MeineSchichtenBadges>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const OffenesEnde: Story = {
  args: {
    isFirstShiftOfDay: false,
    isLastOnPosition: true,
    hasOpenEnd: true,
  },
};

export const KeineBadges: Story = {
  args: {
    sitzplatz: false,
    funk: false,
    hasOpenEnd: false,
    isFirstShiftOfDay: false,
    isLastShiftOfDay: false,
    isLastOnPosition: false,
    hasParkausweis: false,
  },
};
