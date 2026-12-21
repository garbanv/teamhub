import { afterAll, vi } from "vitest";

import { session } from "./session-state";

// Route handlers read the signed-in user through lib/session, which needs a
// real Next.js request. Tests pick the user with signInAs() instead.
vi.mock("@/lib/session", () => ({
  getCurrentUser: async () => session.user,
  getSession: async () =>
    session.user ? { user: session.user, session: { id: "test" } } : null,
  requireUser: async () => {
    if (!session.user) throw new Error("Not signed in");
    return session.user;
  },
}));

afterAll(async () => {
  const { pool } = await import("@/lib/db");
  await pool.end();
});
