import { beforeAll, describe, expect, it } from "vitest";

import { query } from "@/lib/db";
import { createProject } from "@/lib/projects";
import { createTask, getMyTaskFilterOptions, getTasksForUser } from "@/lib/tasks";
import {
  myTaskSortOptions,
  type MyTaskFilters,
  type MyTaskSort,
} from "@/lib/task-view";
import type { TaskPriority } from "@/lib/types";
import { createWorkspace } from "@/lib/workspaces";

import { createUser } from "./helpers";

let userId: string;
let workspaceId: string;
let alphaId: string;
let betaId: string;

async function titles(filters: MyTaskFilters = {}, sort?: MyTaskSort) {
  const tasks = await getTasksForUser(
    workspaceId,
    userId,
    "my-tasks",
    100,
    filters,
    sort,
  );
  return tasks.map((task) => task.title);
}

beforeAll(async () => {
  userId = (await createUser("Sorter")).id;
  const otherId = (await createUser("Other")).id;
  workspaceId = (await createWorkspace(userId, "Sorting")).id;
  await query(
    "insert into workspace_members (workspace_id, user_id, role) values ($1, $2, 'member')",
    [workspaceId, otherId],
  );

  const project = async (name: string, key: string) =>
    (
      await createProject({
        workspaceId,
        userId,
        name,
        key,
        description: null,
        color: "#6366f1",
        icon: "folder",
        leadId: null,
      })
    ).id;
  betaId = await project("beta", "BETA");
  alphaId = await project("Alpha", "ALPHA");

  async function add(input: {
    title: string;
    projectId: string;
    category: string;
    priority: TaskPriority;
    due: number | null;
    created: number;
    updated: number;
    assigneeId?: string;
  }) {
    const { rows } = await query<{ id: string }>(
      "select id from project_statuses where project_id = $1 and category = $2 order by position limit 1",
      [input.projectId, input.category],
    );
    const task = await createTask({
      workspaceId,
      projectId: input.projectId,
      actorId: userId,
      title: input.title,
      statusId: rows[0]!.id,
      priority: input.priority,
      assigneeIds: [input.assigneeId ?? userId],
    });
    await query(
      `update tasks set
        due_date = current_date + $2::int,
        created_at = now() - make_interval(days => $3::int)
      where id = $1`,
      [task.id, input.due, input.created],
    );
    // A trigger may maintain updated_at, so bypass triggers for the backdate.
    await query(
      `with off as (select set_config('session_replication_role', 'replica', true))
       update tasks set updated_at = now() - make_interval(days => $2::int)
       from off where id = $1`,
      [task.id, input.updated],
    );
  }

  await add({ title: "banana", projectId: alphaId, category: "in_progress", priority: "low", due: 5, created: 40, updated: 0 });
  await add({ title: "Apple", projectId: betaId, category: "todo", priority: "urgent", due: null, created: 20, updated: 10 });
  await add({ title: "cherry", projectId: betaId, category: "backlog", priority: "high", due: -2, created: 0, updated: 3 });
  await add({ title: "finished", projectId: alphaId, category: "done", priority: "high", due: 0, created: 0, updated: 0 });
  await add({ title: "not mine", projectId: alphaId, category: "todo", priority: "high", due: 0, created: 0, updated: 0, assigneeId: otherId });
});

describe("My Tasks sorting", () => {
  const expected: Record<MyTaskSort, string[]> = {
    due_asc: ["cherry", "banana", "Apple"],
    due_desc: ["banana", "cherry", "Apple"],
    priority: ["Apple", "cherry", "banana"],
    status: ["cherry", "Apple", "banana"],
    project: ["banana", "cherry", "Apple"],
    title_asc: ["Apple", "banana", "cherry"],
    title_desc: ["cherry", "banana", "Apple"],
    created_desc: ["cherry", "Apple", "banana"],
    created_asc: ["banana", "Apple", "cherry"],
    updated_desc: ["banana", "cherry", "Apple"],
    updated_asc: ["Apple", "cherry", "banana"],
  };

  it.each(myTaskSortOptions)("sorts by %s", async (sort) => {
    expect(await titles({}, sort)).toEqual(expected[sort]);
  });

  it("keeps soonest due date as the default", async () => {
    expect(await titles()).toEqual(expected.due_asc);
  });
});

describe("My Tasks filtering", () => {
  it("filters by each field", async () => {
    expect(await titles({ project: alphaId })).toEqual(["banana"]);
    expect(await titles({ priority: "urgent" })).toEqual(["Apple"]);
    expect(await titles({ due: "overdue" })).toEqual(["cherry"]);
    expect(await titles({ due: "week" })).toEqual(["banana"]);
    expect(await titles({ due: "no_date" })).toEqual(["Apple"]);
    expect(await titles({ created: "today" })).toEqual(["cherry"]);
    expect(await titles({ created: "month" })).toEqual(["cherry", "Apple"]);
    expect(await titles({ updated: "week" })).toEqual(["cherry", "banana"]);
  });

  it("matches a status by name across projects, ignoring case", async () => {
    const { rows } = await query<{ name: string }>(
      "select name from project_statuses where project_id = $1 and category = 'todo' order by position limit 1",
      [betaId],
    );
    expect(await titles({ status: rows[0]!.name.toUpperCase() })).toEqual([
      "Apple",
    ]);
  });

  it("combines filters", async () => {
    expect(await titles({ project: betaId, created: "month" }, "title_asc")).toEqual(
      ["Apple", "cherry"],
    );
    expect(await titles({ project: alphaId, priority: "urgent" })).toEqual([]);
  });

  it("offers only projects and statuses from the user's open tasks", async () => {
    const options = await getMyTaskFilterOptions(workspaceId, userId);
    expect(options.projects.map((project) => project.name)).toEqual([
      "Alpha",
      "beta",
    ]);
    expect(options.statuses).toHaveLength(3);
  });
});
