import type { PoolClient } from "pg";

import { buildNotificationEmail } from "./email-templates";
import { isEmailConfigured } from "./email";

export type EmailEvent = "assigned" | "comment" | "mention";

const preferenceColumns: Record<EmailEvent, string> = {
  assigned: "email_on_assigned",
  comment: "email_on_comment",
  mention: "email_on_mention",
};

/**
 * Queue notification emails for the people who switched this event on in
 * My preferences. Runs inside the caller's transaction, so the email is sent
 * only if the task or comment is saved. Returns the user IDs that were queued.
 */
export async function enqueuePreferenceEmails(
  client: PoolClient,
  input: {
    workspaceId: string;
    userIds: string[];
    event: EmailEvent;
    title: string;
    body?: string | null;
    taskId: string;
  },
): Promise<string[]> {
  if (!isEmailConfigured() || input.userIds.length === 0) return [];

  const column = preferenceColumns[input.event];

  // A savepoint keeps a failed email lookup from aborting the transaction:
  // email must never make the underlying task/comment change fail.
  await client.query("savepoint enqueue_email");
  try {
    const { rows } = await client.query<{
      userId: string;
      email: string;
      recipientName: string;
      workspaceName: string;
      workspaceSlug: string;
    }>(
      `
        select
          u.id as "userId",
          u.email,
          u.name as "recipientName",
          w.name as "workspaceName",
          w.slug as "workspaceSlug"
        from "user" u
        join user_preferences up on up.user_id = u.id
        join workspaces w on w.id = $2
        where u.id = any($1::text[]) and up.${column}
      `,
      [input.userIds, input.workspaceId],
    );

    for (const recipient of rows) {
      const email = buildNotificationEmail({
        title: input.title,
        body: input.body,
        recipientName: recipient.recipientName,
        workspaceName: recipient.workspaceName,
        workspaceSlug: recipient.workspaceSlug,
        notificationType: input.event,
        taskId: input.taskId,
      });

      await client.query(
        `
          insert into email_outbox
            (workspace_id, user_id, to_email, subject, text_body, html_body)
          values ($1, $2, $3, $4, $5, $6)
        `,
        [
          input.workspaceId,
          recipient.userId,
          recipient.email,
          email.subject,
          email.text,
          email.html,
        ],
      );
    }
    await client.query("release savepoint enqueue_email");
    return rows.map((row) => row.userId);
  } catch (error) {
    await client.query("rollback to savepoint enqueue_email");
    console.error(
      "[email] could not queue notification email:",
      error instanceof Error ? error.message : error,
    );
    return [];
  }
}
