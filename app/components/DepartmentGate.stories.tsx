import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import DepartmentGate from "./DepartmentGate";

const meta = {
  title: "Components/DepartmentGate",
  component: DepartmentGate,
  tags: ["autodocs"],
  args: {
    children: (
      <div className="card bg-base-100 shadow">
        <div className="card-body">
          <h2 className="card-title">Abteilungs-Seite</h2>
          <p>Dieser Inhalt ist für Admins und Hauptordner freigegeben.</p>
        </div>
      </div>
    ),
  },
} satisfies Meta<typeof DepartmentGate>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { globals: { role: "admin" } };

export const Hauptordner: Story = { globals: { role: "hauptordner" } };

export const Member: Story = { globals: { role: "member" } };
