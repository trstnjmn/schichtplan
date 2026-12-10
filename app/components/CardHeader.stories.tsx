import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { CardHeader } from "./CardHeader";
import {
  beispielMitarbeiter,
  beispielPosition,
  weitererMitarbeiter,
} from "../../.storybook/fixtures";

const meta = {
  title: "Components/CardHeader",
  component: CardHeader,
  tags: ["autodocs"],
  args: {
    item: {
      name: beispielMitarbeiter.name,
      team: beispielMitarbeiter.team,
      funk: beispielMitarbeiter.funk,
      extraschicht: beispielMitarbeiter.extraschicht,
      details: beispielMitarbeiter.details,
    },
  },
} satisfies Meta<typeof CardHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Position: Story = {
  args: {
    item: {
      position: beispielPosition.position,
      team: beispielPosition.team,
      funk: beispielPosition.funk,
      details: beispielPosition.details,
    },
  },
};

export const OhneFunk: Story = {
  args: {
    item: {
      name: weitererMitarbeiter.name,
      team: weitererMitarbeiter.team,
      funk: weitererMitarbeiter.funk,
    },
  },
};
