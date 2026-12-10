import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import DevUserSwitcher from "./DevUserSwitcher";

const meta = {
  title: "Components/DevUserSwitcher",
  component: DevUserSwitcher,
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component:
          "Dev-Umschalter für Testkonten. Er rendert nur bei NEXT_PUBLIC_DEV_MODE=true auf localhost und wenn Dev-Konten konfiguriert sind; ohne diese Env-Variablen ist die Canvas leer.",
      },
    },
  },
} satisfies Meta<typeof DevUserSwitcher>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
