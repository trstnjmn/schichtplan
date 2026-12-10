import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import LanguageSwitcher from "./LanguageSwitcher";

const meta = {
  title: "Components/LanguageSwitcher",
  component: LanguageSwitcher,
  parameters: {
    docs: {
      description: {
        component:
          "Sprachauswahl (de/en/ru). Die aktive Sprache kommt aus dem Sprach-Toolbar-Global und wird in den I18n-Context übernommen.",
      },
    },
  },
} satisfies Meta<typeof LanguageSwitcher>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
