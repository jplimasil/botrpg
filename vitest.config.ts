import { defineConfig } from "vitest/config";

export default defineConfig({
  esbuild: { jsx: "automatic" },
  test: { environment: "node", include: ["src/**/__tests__/**/*.test.ts", "src/**/__tests__/**/*.test.tsx", "scripts/**/__tests__/**/*.test.ts"] },
});
