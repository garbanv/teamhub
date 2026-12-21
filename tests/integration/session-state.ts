import type { SessionUser } from "@/lib/types";

/** The signed-in user seen by every route handler. `null` means signed out. */
export const session: { user: SessionUser | null } = { user: null };
