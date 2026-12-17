import { query } from "./db";
import { projectTaskViews, type ProjectTaskView } from "./task-view";

export type UserPreferences = {
  defaultProjectView: ProjectTaskView;
  pushOnAssigned: boolean;
  pushOnComment: boolean;
};

export type UserPreferencesUpdate = Partial<UserPreferences>;

export async function getUserPreferences(
  userId: string,
): Promise<UserPreferences> {
  const { rows } = await query<{
    defaultProjectView: string;
    pushOnAssigned: boolean;
    pushOnComment: boolean;
  }>(
    `select
       default_project_view as "defaultProjectView",
       push_on_assigned as "pushOnAssigned",
       push_on_comment as "pushOnComment"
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
  };
}

export async function updateUserPreferences(
  userId: string,
  input: UserPreferencesUpdate,
): Promise<UserPreferences> {
  const current = await getUserPreferences(userId);
  const next = { ...current, ...input };
  await query(
    `insert into user_preferences
       (user_id, default_project_view, push_on_assigned, push_on_comment)
     values ($1, $2, $3, $4)
     on conflict (user_id) do update
       set default_project_view = excluded.default_project_view,
           push_on_assigned = excluded.push_on_assigned,
           push_on_comment = excluded.push_on_comment,
           updated_at = now()`,
    [userId, next.defaultProjectView, next.pushOnAssigned, next.pushOnComment],
  );
  return getUserPreferences(userId);
}
