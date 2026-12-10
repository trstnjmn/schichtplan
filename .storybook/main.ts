import type { StorybookConfig } from "@storybook/nextjs-vite";

const config: StorybookConfig = {
  stories: ["../app/**/*.stories.@(ts|tsx)"],
  addons: ["@storybook/addon-docs"],
  framework: {
    name: "@storybook/nextjs-vite",
    options: {},
  },
  staticDirs: ["../public"],
  viteFinal: async (viteConfig) => {
    viteConfig.resolve = viteConfig.resolve ?? {};
    const aliases = (viteConfig.resolve.alias ?? {}) as Record<string, string>;
    const root = process.cwd();

    // Firebase und Provider werden in Stories durch lokale Mocks ersetzt:
    // keine env-Variablen, keine Firestore-Listener, deterministische Rollen.
    viteConfig.resolve.alias = {
      ...aliases,
      "@/app/lib/TenantProvider": `${root}/.storybook/mocks/tenant.tsx`,
      "@/app/lib/DataProvider": `${root}/.storybook/mocks/data.tsx`,
      "@/app/lib/firebase": `${root}/.storybook/mocks/firebase.ts`,
      "@/app/lib/getMitarbeiter": `${root}/.storybook/mocks/getMitarbeiter.ts`,
      "@/app/lib/getPositions": `${root}/.storybook/mocks/getPositions.ts`,
      "@/app/lib/getTeams": `${root}/.storybook/mocks/getTeams.ts`,
      "@/app/lib/getAppSettings": `${root}/.storybook/mocks/getAppSettings.ts`,
    };

    return viteConfig;
  },
};

export default config;
