import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import Pagination from "./Pagination";

const meta = {
  title: "Components/Pagination",
  component: Pagination,
  tags: ["autodocs"],
  args: {
    itemsPerPage: 10,
    totalItems: 95,
    paginate: fn(),
    currentPage: 1,
  },
  parameters: {
    docs: {
      description: {
        component:
          "Seitennavigation für Tabellen und Karten. Klicks rufen den `paginate`-Spy auf; ab mehr als zehn Seiten erscheinen Auslassungspunkte.",
      },
    },
  },
} satisfies Meta<typeof Pagination>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const MittlereSeite: Story = {
  args: { currentPage: 5 },
};

export const VieleSeiten: Story = {
  args: { totalItems: 250, currentPage: 12 },
};
