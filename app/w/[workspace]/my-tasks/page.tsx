import type { Metadata } from "next";

import { MyTasksControls } from "@/components/workspace/task/my-tasks-controls";
import { PersonalTaskView } from "@/components/workspace/task/personal-task-view";
import { parseMyTasksParams } from "@/lib/task-view";
import { getMyTaskFilterOptions, getTasksForUser } from "@/lib/tasks";
import { requireWorkspacePage } from "@/lib/workspace-page";

export const metadata: Metadata = { title: "My Tasks" };

export default async function MyTasksPage({
  params,
  searchParams,
}: {
  params: Promise<{ workspace: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { workspace: slug } = await params;
  const { user, workspace } = await requireWorkspacePage(slug);
  const { filters, sort } = parseMyTasksParams(await searchParams);
  const [tasks, options] = await Promise.all([
    getTasksForUser(workspace.id, user.id, "my-tasks", 100, filters, sort),
    getMyTaskFilterOptions(workspace.id, user.id),
  ]);
  const isFiltered = Object.keys(filters).length > 0;
  return (
    <PersonalTaskView
      view="my-tasks"
      tasks={tasks}
      workspaceSlug={workspace.slug}
      isFiltered={isFiltered}
      controls={
        // With no open tasks at all there is nothing to filter or sort.
        options.projects.length > 0 || isFiltered ? (
          <MyTasksControls
            basePath={`/w/${workspace.slug}/my-tasks`}
            filters={filters}
            sort={sort}
            projects={options.projects}
            statuses={options.statuses}
          />
        ) : undefined
      }
    />
  );
}
