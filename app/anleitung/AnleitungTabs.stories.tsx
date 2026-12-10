import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import AnleitungTabs from "./AnleitungTabs";

// Die Komponente bekommt den Markdown-Text als Prop; die asset/source-Imports
// gibt es nur in app/anleitung/page.tsx und sind hier nicht nötig.
const contents = {
  benutzer: `# Anleitung für Mitarbeitende

Willkommen im Schichtplan! Wähle **Meine Schichten**, um deine Verfügbarkeiten zu pflegen.

1. Öffne deine Schichtübersicht.
2. Trage deine verfügbaren Zeiten ein.
3. Prüfe deine zugewiesenen Schichten.

Weitere Hinweise stehen in der [Anleitung für Hauptordner](./ANLEITUNG_HAUPTORDNER.md).
`,
  hauptordner: `# Anleitung für Hauptordner

Als Hauptordner kannst du Mitarbeitende Positionen zuweisen. Ändere keine Positionsbezeichnungen.

| Aufgabe | Erlaubt |
| --- | --- |
| Zuweisungen ändern | Ja |
| Positionen anlegen | Nein |
`,
  admin: `# Anleitung für Administratoren

Administratoren verwalten Mitarbeitende, Positionen, Teams und Einstellungen. Siehe auch die [Anleitung für Sysadmins](./ANLEITUNG_SYSADMIN.md).
`,
  sysadmin: `# Anleitung für Sysadmins

Sysadmins verwalten Instanzen, Benutzerkonten und Einladungen. Alle anderen Anleitungen sind ebenfalls sichtbar.
`,
};

const meta = {
  title: "App/AnleitungTabs",
  component: AnleitungTabs,
  tags: ["autodocs"],
  args: { contents },
  parameters: {
    docs: {
      description: {
        component:
          "Sichtbare Tabs richten sich nach dem role-Toolbar-Global: member sieht nur 'benutzer', hauptordner zusätzlich 'hauptordner', admin auch 'admin' und sysadmin alle. Querverweise auf .md-Dateien wechseln innerhalb der Tabs.",
      },
    },
  },
} satisfies Meta<typeof AnleitungTabs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Hauptordner: Story = {
  globals: { role: "hauptordner" },
};

export const Mitglied: Story = {
  globals: { role: "member" },
};

export const Sysadmin: Story = {
  globals: { role: "sysadmin" },
};
