import { execFileSync } from "node:child_process";
import path from "node:path";

import { Client } from "pg";

import { testDatabaseUrl } from "../../vitest.config";

/**
 * Recreates the test database from scratch and applies every migration.
 * Refuses to touch any database whose name does not end in "_test", so a
 * misconfigured TEST_DATABASE_URL can never wipe development or production data.
 */
export default async function setup() {
  const url = new URL(testDatabaseUrl);
  const name = decodeURIComponent(url.pathname.slice(1));
  if (!/^[a-z0-9_]+_test$/.test(name)) {
    throw new Error(
      `TEST_DATABASE_URL must point at a database whose name ends in "_test" (got "${name}").`,
    );
  }

  const adminUrl = new URL(testDatabaseUrl);
  adminUrl.pathname = "/postgres";
  const admin = new Client({ connectionString: adminUrl.toString() });
  await admin.connect();
  try {
    await admin.query(`drop database if exists "${name}" with (force)`);
    await admin.query(`create database "${name}"`);
  } finally {
    await admin.end();
  }

  execFileSync(process.execPath, [path.join("scripts", "migrate.mjs")], {
    env: { ...process.env, DATABASE_URL: testDatabaseUrl },
    stdio: "pipe",
  });
}
