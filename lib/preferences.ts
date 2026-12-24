import { query } from "./db";
import { projectTaskViews, type ProjectTaskView } from "./task-view";

export type UserPreferences = {
  defaultProjectView: ProjectTaskView;
  pushOnAssigned: boolean;
  pushOnComment: boolean;
  pushOnMention: boolean;
  emailOnAssigned: boolean;
  emailOnComment: boolean;
  emailOnMention: boolean;
};

export type UserPreferencesUpdate = Partial<UserPreferences>;

export async function getUserPreferences(
  userId: string,
): Promise<UserPreferences> {
  const { rows } = await query<{
    defaultProjectView: string;
    pushOnAssigned: boolean;
    pushOnComment: boolean;
    pushOnMention: boolean;
    emailOnAssigned: boolean;
    emailOnComment: boolean;
    emailOnMention: boolean;
  }>(
    `select
       default_project_view as "defaultProjectView",
       push_on_assigned as "pushOnAssigned",
       push_on_comment as "pushOnComment",
       push_on_mention as "pushOnMention",
       email_on_assigned as "emailOnAssigned",
       email_on_comment as "emailOnComment",
       email_on_mention as "emailOnMention"
     from user_preferences where user_id = $1`,
    [userId],
  );
  const row = rows[0];
  const value = row?.defaultProjectView as ProjectTaskView | undefined;
  return {
    defaultProjectView:
      value && projectTaskViews.includes(value) ? value : "list",
    pushOnAssigned: row?.pushOnAssigned ?? false,
    pushOnComment: row?.pushOnComment ?? false,
    pushOnMention: row?.pushOnMention ?? false,
    emailOnAssigned: row?.emailOnAssigned ?? false,
    emailOnComment: row?.emailOnComment ?? false,
    emailOnMention: row?.emailOnMention ?? false,
  };
}

export async function updateUserPreferences(
  userId: string,
  input: UserPreferencesUpdate,
): Promise<UserPreferences> {
  // Write only the fields that were sent, so two switches flipped at the same
  // time cannot overwrite each other with stale values.
  await query(
    `insert into user_preferences as up
       (user_id, default_project_view, push_on_assigned, push_on_comment,
        push_on_mention, email_on_assigned, email_on_comment, email_on_mention)
     values ($1, coalesce($2::text, 'list'), coalesce($3::boolean, false),
       coalesce($4::boolean, false), coalesce($5::boolean, false),
       coalesce($6::boolean, false), coalesce($7::boolean, false),
       coalesce($8::boolean, false))
     on conflict (user_id) do update
       set default_project_view = coalesce($2::text, up.default_project_view),
           push_on_assigned = coalesce($3::boolean, up.push_on_assigned),
           push_on_comment = coalesce($4::boolean, up.push_on_comment),
           push_on_mention = coalesce($5::boolean, up.push_on_mention),
           email_on_assigned = coalesce($6::boolean, up.email_on_assigned),
           email_on_comment = coalesce($7::boolean, up.email_on_comment),
           email_on_mention = coalesce($8::boolean, up.email_on_mention),
           updated_at = now()`,
    [
      userId,
      input.defaultProjectView ?? null,
      input.pushOnAssigned ?? null,
      input.pushOnComment ?? null,
      input.pushOnMention ?? null,
      input.emailOnAssigned ?? null,
      input.emailOnComment ?? null,
      input.emailOnMention ?? null,
    ],
  );
  return getUserPreferences(userId);
}
