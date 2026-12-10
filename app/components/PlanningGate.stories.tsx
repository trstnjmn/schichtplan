import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import PlanningGate from "./PlanningGate";

const meta = {
  title: "Components/PlanningGate",
  component: PlanningGate,
  tags: ["autodocs"],
  args: {
    children: (
      <div className="card bg-base-100 shadow-sm p-6">
        <h2 className="card-title">Schichtplanung</h2>
        <p>Dieser Bereich ist nur für Admins und Hauptordner zugänglich.</p>
      </div>
    ),
  },
  parameters: {
    docs: {
      description: {
        component:
          "Zugangs-Gate für die Schichtplanung. Die Rolle kommt aus dem Toolbar-Global: Admins und Hauptordner sehen die Kinder, andere Rollen zeigen einen Ladeindikator.",
      },
    },
  },
} satisfies Meta<typeof PlanningGate>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Hauptordner: Story = {
  globals: { role: "hauptordner" },
};

export const Member: Story = {
  globals: { role: "member" },
};
