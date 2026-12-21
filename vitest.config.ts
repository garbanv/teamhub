import path from "node:path";

import { defineConfig } from "vitest/config";

const alias = { "@": path.resolve(__dirname) };

export const testDatabaseUrl =
  process.env.TEST_DATABASE_URL ??
  "postgresql://hub:hub@localhost:5434/hub_test";

export default defineConfig({
  resolve: { alias },
  test: {
    projects: [
      {
        resolve: { alias },
        test: {
          name: "unit",
          environment: "node",
          include: ["tests/unit/**/*.test.ts"],
        },
      },
      {
        resolve: { alias },
        test: {
          name: "integration",
          environment: "node",
          include: ["tests/integration/**/*.test.ts"],
          globalSetup: ["tests/integration/global-setup.ts"],
          setupFiles: ["tests/integration/setup.ts"],
          // Tests share one database, so run files one at a time.
          fileParallelism: false,
          env: {
            DATABASE_URL: testDatabaseUrl,
            BETTER_AUTH_SECRET: "test-secret-that-is-long-enough-for-better-auth",
            BETTER_AUTH_URL: "http://localhost:3000",
            NEXT_PUBLIC_APP_URL: "http://localhost:3000",
            SMTP_HOST: "",
            S3_BUCKET: "",
            VAPID_PUBLIC_KEY: "",
            VAPID_PRIVATE_KEY: "",
          },
        },
      },
    ],
  },
});
