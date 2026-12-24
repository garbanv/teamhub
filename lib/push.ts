import { sendNotification, WebPushError } from "web-push";

import { query } from "./db";

export type PushEvent = "assigned" | "comment" | "mention";

const preferenceColumns: Record<PushEvent, string> = {
  assigned: "push_on_assigned",
  comment: "push_on_comment",
  mention: "push_on_mention",
};

export type PushSubscriptionInput = {
  endpoint: string;
  keys: { p256dh: string; auth: string };
};

type PushPayload = {
  title: string;
  body: string;
  url: string;
  tag: string;
};

function vapidDetails() {
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey) return null;
  return {
    subject: process.env.VAPID_SUBJECT || "mailto:admin@example.com",
    publicKey,
    privateKey,
  };
}

/** The public key browsers need to subscribe, or null when push is off. */
export function getVapidPublicKey() {
  return vapidDetails() ? process.env.VAPID_PUBLIC_KEY! : null;
}

export async function savePushSubscription(
  userId: string,
  subscription: PushSubscriptionInput,
  userAgent: string | null,
) {
  // An endpoint belongs to one browser profile; if someone else signs in on
  // the same browser, the subscription moves to them.
  await query(
    `
      insert into push_subscriptions (user_id, endpoint, p256dh, auth, user_agent)
      values ($1, $2, $3, $4, $5)
      on conflict (endpoint) do update
        set user_id = excluded.user_id,
            p256dh = excluded.p256dh,
            auth = excluded.auth,
            user_agent = excluded.user_agent
    `,
    [
      userId,
      subscription.endpoint,
      subscription.keys.p256dh,
      subscription.keys.auth,
      userAgent?.slice(0, 300) ?? null,
    ],
  );
}

export async function deletePushSubscription(userId: string, endpoint: string) {
  await query(
    "delete from push_subscriptions where user_id = $1 and endpoint = $2",
    [userId, endpoint],
  );
}

/** Returns the user IDs that have this event on and a device to send to. */
async function sendToUsers(
  userIds: string[],
  event: PushEvent,
  payload: PushPayload,
): Promise<string[]> {
  const details = vapidDetails();
  if (!details || userIds.length === 0) return [];

  const column = preferenceColumns[event];
  const { rows } = await query<{
    id: string;
    userId: string;
    endpoint: string;
    p256dh: string;
    auth: string;
  }>(
    `
      select s.id, s.user_id as "userId", s.endpoint, s.p256dh, s.auth
      from push_subscriptions s
      join user_preferences up on up.user_id = s.user_id
      where s.user_id = any($1::text[]) and up.${column}
    `,
    [userIds],
  );

  const body = JSON.stringify(payload);
  await Promise.all(
    rows.map(async (row) => {
      try {
        await sendNotification(
          { endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } },
          body,
          { vapidDetails: details, TTL: 60 * 60 * 24, urgency: "normal" },
        );
        await query(
          "update push_subscriptions set last_used_at = now() where id = $1",
          [row.id],
        );
      } catch (error) {
        // 404/410: the browser dropped this subscription; forget it.
        if (
          error instanceof WebPushError &&
          (error.statusCode === 404 || error.statusCode === 410)
        ) {
          await query("delete from push_subscriptions where id = $1", [row.id]);
          return;
        }
        console.error("[push]", error);
      }
    }),
  );
  return rows.map((row) => row.userId);
}

/**
 * Send push notifications without blocking the request. Call it only after
 * the database transaction that made the change has committed.
 */
export function queuePush(
  userIds: string[],
  event: PushEvent,
  payload: PushPayload,
) {
  if (!vapidDetails() || userIds.length === 0) return;
  void sendToUsers(userIds, event, payload).catch((error) =>
    console.error("[push]", error),
  );
}

/**
 * Push a new comment: mentioned people get the mention, and assignees who were
 * not already told about the mention get the comment. Nobody gets both.
 */
export function queueCommentPush(input: {
  mentionIds: string[];
  assigneeIds: string[];
  mention: PushPayload;
  comment: PushPayload;
}) {
  if (!vapidDetails()) return;
  void (async () => {
    const mentioned = new Set(
      await sendToUsers(input.mentionIds, "mention", input.mention),
    );
    await sendToUsers(
      input.assigneeIds.filter((id) => !mentioned.has(id)),
      "comment",
      input.comment,
    );
  })().catch((error) => console.error("[push]", error));
}

export async function getTaskPushContext(taskId: string) {
  const { rows } = await query<{
    workspaceSlug: string;
    identifier: string;
    title: string;
    assigneeIds: string[];
  }>(
    `
      select
        w.slug as "workspaceSlug",
        (p.key || '-' || t.number::text) as identifier,
        t.title,
        coalesce(
          array_agg(ta.user_id) filter (where ta.user_id is not null),
          '{}'
        ) as "assigneeIds"
      from tasks t
      join projects p on p.id = t.project_id
      join workspaces w on w.id = p.workspace_id
      left join task_assignees ta on ta.task_id = t.id
      where t.id = $1
      group by w.slug, p.key, t.number, t.title
    `,
    [taskId],
  );
  return rows[0] ?? null;
}
