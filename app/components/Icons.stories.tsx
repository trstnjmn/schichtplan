import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import {
  ChairIcon,
  ClipboardIcon,
  EditIcon,
  ExportIcon,
  ExtraSchichtIcon,
  FunkIcon,
  HeartIcon,
  HeartIconOutline,
  InfoIcon,
  LanguagesIcon,
  PlusIcon,
  PrintIcon,
  TeamHeader,
  TrashIcon,
} from "./Icons";

const meta = {
  title: "Components/Icons",
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component:
          "Galerie aller aus Icons.tsx exportierten Icons inklusive TeamHeader.",
      },
    },
  },
  render: () => (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
      {[
        { name: "FunkIcon", icon: <FunkIcon /> },
        { name: "ExtraSchichtIcon", icon: <ExtraSchichtIcon /> },
        { name: "InfoIcon", icon: <InfoIcon /> },
        { name: "LanguagesIcon", icon: <LanguagesIcon /> },
        { name: "ChairIcon", icon: <ChairIcon /> },
        { name: "EditIcon", icon: <EditIcon /> },
        { name: "ClipboardIcon", icon: <ClipboardIcon /> },
        { name: "TrashIcon", icon: <TrashIcon /> },
        { name: "PlusIcon", icon: <PlusIcon /> },
        { name: "PrintIcon", icon: <PrintIcon /> },
        { name: "ExportIcon", icon: <ExportIcon /> },
        { name: "HeartIcon", icon: <HeartIcon /> },
        { name: "HeartIconOutline", icon: <HeartIconOutline /> },
      ].map(({ name, icon }) => (
        <div
          key={name}
          className="flex items-center gap-2 rounded-lg border border-base-300 bg-base-100 p-3"
        >
          {icon}
          <span className="text-sm">{name}</span>
        </div>
      ))}
      <div className="flex items-center gap-2 rounded-lg border border-base-300 bg-base-100 p-3">
        <TeamHeader teamHeader="Team Nord" color="#2563eb" />
      </div>
    </div>
  ),
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
