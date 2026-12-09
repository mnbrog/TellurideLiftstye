import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": path.join(import.meta.dirname, "apps/web/src") },
  },
  test: {
    include: [
      "packages/*/test/**/*.test.ts",
      "scripts/test/**/*.test.ts",
      "apps/web/test/**/*.test.{ts,tsx}",
    ],
    environment: "node",
  },
});
