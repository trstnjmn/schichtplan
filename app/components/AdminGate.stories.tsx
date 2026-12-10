import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import AdminGate from "./AdminGate";

const meta = {
  title: "Components/AdminGate",
  component: AdminGate,
  tags: ["autodocs"],
  args: {
    children: (
      <div className="card bg-base-100 shadow">
        <div className="card-body">
          <h2 className="card-title">Adminbereich</h2>
          <p>Nur Admins dürfen diese Seite sehen.</p>
        </div>
      </div>
    ),
  },
} satisfies Meta<typeof AdminGate>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { globals: { role: "admin" } };

export const Hauptordner: Story = { globals: { role: "hauptordner" } };

export const Member: Story = { globals: { role: "member" } };
