import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    agentUpgrade: "security",
  },
  // Die Anleitungen liegen als Markdown im Projektstamm und werden zur
  // Build-Zeit als Text importiert (auch für den Webpack-Fallback).
  turbopack: {
    rules: {
      "*.md": { type: "text" },
    },
  },
  webpack(config) {
    config.module.rules.push({ test: /\.md$/, type: "asset/source" });
    return config;
  },
};

export default nextConfig;
