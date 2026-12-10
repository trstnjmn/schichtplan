import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import SortableTh from "./SortableTh";

const meta = {
  title: "Components/SortableTh",
  component: SortableTh,
  tags: ["autodocs"],
  args: {
    label: "Name",
    sortKey: "name",
    currentSortKey: "name",
    sortDirection: "asc",
    onSort: fn(),
  },
  render: (args) => (
    <table className="table w-auto">
      <thead>
        <tr>
          <SortableTh {...args} />
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Maria Example</td>
        </tr>
      </tbody>
    </table>
  ),
} satisfies Meta<typeof SortableTh>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Absteigend: Story = {
  args: { sortDirection: "desc" },
};

export const NichtAktiv: Story = {
  args: { label: "Team", sortKey: "team", currentSortKey: "name" },
};
