import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import ClientShell from "./ClientShell";

const meta = {
  title: "Components/ClientShell",
  component: ClientShell,
  tags: ["autodocs"],
  args: {
    children: (
      <div className="card bg-base-100 shadow">
        <div className="card-body">
          <h1 className="card-title">Geschützter Bereich</h1>
          <p>Dieser Inhalt wird nach erfolgreichem Zugang angezeigt.</p>
        </div>
      </div>
    ),
  },
} satisfies Meta<typeof ClientShell>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
