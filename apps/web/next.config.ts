import path from "node:path";
import type { NextConfig } from "next";

const repoRoot = path.join(import.meta.dirname, "../..");

const nextConfig: NextConfig = {
  // Tenant folders live at the repo root, outside this app.
  turbopack: { root: repoRoot },
  outputFileTracingRoot: repoRoot,
  transpilePackages: ["@realtor/config", "@realtor/themes", "@realtor/mls", "@realtor/search"],
  poweredByHeader: false,
  // Stop `next dev` from writing apps/web/AGENTS.md. CLAUDE.md already says to
  // read node_modules/next/dist/docs/, and upgrades are done on purpose.
  agentRules: false,
  experimental: { agentUpgrade: false },
  // Browsers ask for /favicon.ico whatever the page says. Per-realtor icons come with logos.
  async rewrites() {
    return [{ source: "/favicon.ico", destination: "/icon.svg" }];
  },
};

export default nextConfig;
