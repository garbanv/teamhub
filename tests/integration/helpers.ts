import { randomUUID } from "node:crypto";

import { query } from "@/lib/db";
import type { SessionUser } from "@/lib/types";

import { session } from "./session-state";

export function signInAs(user: SessionUser | null) {
  session.user = user;
}

export async function createUser(name: string): Promise<SessionUser> {
  const id = randomUUID();
  const email = `${name.toLowerCase()}-${id.slice(0, 8)}@example.com`;
  await query(
    `insert into "user" (id, name, email, "emailVerified") values ($1, $2, $3, true)`,
    [id, name, email],
  );
  return { id, name, email, image: null };
}

type Handler<P> = (
  request: Request,
  context: { params: Promise<P> },
) => Promise<Response>;

/** Calls a Next.js route handler the way the framework would. */
export async function call<P extends Record<string, string>>(
  handler: Handler<P>,
  params: P,
  init: { method?: string; body?: unknown; search?: string } = {},
) {
  const request = new Request(
    `http://localhost:3000/api/test${init.search ?? ""}`,
    {
      method: init.method ?? "GET",
      headers: { "content-type": "application/json" },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    },
  );
  const response = await handler(request, { params: Promise.resolve(params) });
  const text = await response.text();
  let json: any = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = text;
  }
  return { status: response.status, json, headers: response.headers };
}
