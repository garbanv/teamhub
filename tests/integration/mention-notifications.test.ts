import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import * as preferencesRoute from "@/app/api/me/preferences/route";
import * as commentsRoute from "@/app/api/workspaces/[id]/tasks/[taskId]/comments/route";
import * as projects from "@/app/api/workspaces/[id]/projects/route";
import * as tasks from "@/app/api/workspaces/[id]/tasks/route";
import { query } from "@/lib/db";
import { getUserPreferences, updateUserPreferences } from "@/lib/preferences";
import { savePushSubscription } from "@/lib/push";
import type { SessionUser } from "@/lib/types";
import { createWorkspace } from "@/lib/workspaces";

import { call, createUser, signInAs } from "./helpers";

const { sendNotification } = vi.hoisted(() => ({
  sendNotification: vi.fn(async (..._args: unknown[]) => undefined),
}));
vi.mock("web-push", () => ({
  sendNotification,
  WebPushError: class extends Error {},
}));

let author: SessionUser;
let teammate: SessionUser;
let assignee: SessionUser;
let workspaceId: string;
let taskId: string;

async function setPreferences(user: SessionUser, body: Record<string, boolean>) {
  signInAs(user);
  const response = await call(
    preferencesRoute.PATCH as unknown as Parameters<typeof call>[0],
    {},
    { method: "PATCH", body },
  );
  expect(response.status).toBe(200);
  expect(response.json.preferences).toMatchObject(body);
}

async function comment(mentions: SessionUser[]) {
  signInAs(author);
  const response = await call(
    commentsRoute.POST,
    { id: workspaceId, taskId },
    {
      method: "POST",
      body: {
        text: `Please look ${mentions.map((user) => `@${user.name}`).join(" ")}`,
        mentionIds: mentions.map((user) => user.id),
      },
    },
  );
  expect(response.status).toBe(201);
}

async function bell(user: SessionUser) {
  const { rows } = await query<{ type: string }>(
    "select type from notifications where user_id = $1",
    [user.id],
  );
  return rows.map((row) => row.type);
}

async function emails(user: SessionUser) {
  const { rows } = await query<{ subject: string }>(
    "select subject from email_outbox where user_id = $1",
    [user.id],
  );
  return rows.map((row) => row.subject);
}

function pushes() {
  return sendNotification.mock.calls.map((args) => ({
    endpoint: (args[0] as { endpoint: string }).endpoint,
    title: JSON.parse(args[1] as string).title as string,
  }));
}

const endpoint = (user: SessionUser) => `https://push.example.com/${user.id}`;

beforeAll(async () => {
  vi.stubEnv("SMTP_HOST", "127.0.0.1");
  vi.stubEnv("SMTP_FROM", "hub@example.com");
  vi.stubEnv("VAPID_PUBLIC_KEY", "public");
  vi.stubEnv("VAPID_PRIVATE_KEY", "private");

  author = await createUser("Author");
  teammate = await createUser("Teammate");
  assignee = await createUser("Assignee");
  workspaceId = (await createWorkspace(author.id, "Mentions")).id;
  for (const user of [teammate, assignee]) {
    await query(
      "insert into workspace_members (workspace_id, user_id, role) values ($1, $2, 'member')",
      [workspaceId, user.id],
    );
    await savePushSubscription(
      user.id,
      { endpoint: endpoint(user), keys: { p256dh: "p", auth: "a" } },
      null,
    );
  }

  signInAs(author);
  const project = await call(projects.POST, { id: workspaceId }, {
    method: "POST",
    body: { name: "Mentions", key: "MEN" },
  });
  const task = await call(tasks.POST, { id: workspaceId }, {
    method: "POST",
    body: { projectId: project.json.project.id, title: "Not urgent" },
  });
  expect(task.status).toBe(201);
  taskId = task.json.task.id;
  await query("insert into task_assignees (task_id, user_id) values ($1, $2)", [
    taskId,
    assignee.id,
  ]);
});

beforeEach(async () => {
  await query("delete from notifications");
  await query("delete from email_outbox");
  await query("delete from user_preferences");
  sendNotification.mockClear();
});

describe("mention notifications on a non-urgent task", () => {
  it("shows in the bell only, when email and push are off", async () => {
    await comment([teammate]);
    expect(await bell(teammate)).toEqual(["mentioned"]);
    expect(await bell(assignee)).toEqual([]);
    expect(await emails(teammate)).toEqual([]);
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(pushes()).toEqual([]);
  });

  it("emails and pushes a mentioned person who is not assigned", async () => {
    await setPreferences(teammate, { emailOnMention: true, pushOnMention: true });
    await comment([teammate]);
    expect(await emails(teammate)).toEqual(["Author mentioned you on MEN-1"]);
    await vi.waitFor(() =>
      expect(pushes()).toEqual([
        { endpoint: endpoint(teammate), title: "Author mentioned you on MEN-1" },
      ]),
    );
  });

  it("sends a mentioned assignee one message, not two", async () => {
    await setPreferences(assignee, {
      emailOnMention: true,
      emailOnComment: true,
      pushOnMention: true,
      pushOnComment: true,
    });
    await comment([assignee]);
    expect(await emails(assignee)).toEqual(["Author mentioned you on MEN-1"]);
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(pushes().map((push) => push.title)).toEqual([
      "Author mentioned you on MEN-1",
    ]);
  });

  it("falls back to the comment message when only comments are on", async () => {
    await setPreferences(assignee, { emailOnComment: true, pushOnComment: true });
    await comment([assignee]);
    expect(await emails(assignee)).toEqual(["Author commented on MEN-1"]);
    await vi.waitFor(() =>
      expect(pushes().map((push) => push.title)).toEqual([
        "Author commented on MEN-1",
      ]),
    );
  });

  it("never notifies people who mention themselves", async () => {
    await setPreferences(author, { emailOnMention: true, pushOnMention: true });
    await comment([author]);
    expect(await bell(author)).toEqual([]);
    expect(await emails(author)).toEqual([]);
  });
});

describe("saving preferences", () => {
  it("keeps every change when switches are saved at the same time", async () => {
    await Promise.all([
      updateUserPreferences(teammate.id, { emailOnMention: true }),
      updateUserPreferences(teammate.id, { pushOnMention: true }),
      updateUserPreferences(teammate.id, { defaultProjectView: "board" }),
    ]);
    await updateUserPreferences(teammate.id, { emailOnMention: false });
    expect(await getUserPreferences(teammate.id)).toMatchObject({
      defaultProjectView: "board",
      emailOnMention: false,
      pushOnMention: true,
      pushOnComment: false,
    });
  });
});
