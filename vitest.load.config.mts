import "dotenv/config";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/** Load test against the local development database; see docs/LOAD_TEST.md. */
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "server-only": fileURLToPath(
        new URL("./tests/support/server-only.ts", import.meta.url),
      ),
    },
  },
  test: {
    environment: "node",
    fileParallelism: false,
    include: ["tests/load/**/*.load.ts"],
    testTimeout: 1_800_000,
    hookTimeout: 120_000,
  },
});
