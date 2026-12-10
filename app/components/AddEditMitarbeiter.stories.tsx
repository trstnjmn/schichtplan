import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import AddEditMitarbeiter from "./AddEditMitarbeiter";
import {
  beispielMitarbeiter,
  weitererMitarbeiter,
} from "../../.storybook/fixtures";

const meta = {
  title: "Components/AddEditMitarbeiter",
  component: AddEditMitarbeiter,
  tags: ["autodocs"],
  args: {
    isOpen: true,
    onClose: fn(),
    onMitarbeiterAdded: fn(),
    onMitarbeiterUpdated: fn(),
  },
} satisfies Meta<typeof AddEditMitarbeiter>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Bearbeiten: Story = {
  args: { initialData: beispielMitarbeiter },
};

export const WeitererMitarbeiter: Story = {
  args: { initialData: weitererMitarbeiter },
};
