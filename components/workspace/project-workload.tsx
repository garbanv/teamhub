import Link from "next/link";
import { ArrowRight, FolderKanban } from "lucide-react";

import { Card, CardHeader, EmptyState } from "@/components/workspace/page";
import type { ProjectWorkload } from "@/lib/projects";

const segments = [
  { key: "backlog", label: "Backlog", color: "#94a3b8" },
  { key: "todo", label: "Todo", color: "#3b82f6" },
  { key: "inProgress", label: "In progress", color: "#eab308" },
] as const;

export function ProjectWorkloadCard({
  projects,
  workspaceSlug,
}: {
  projects: ProjectWorkload[];
  workspaceSlug: string;
}) {
  const base = `/w/${workspaceSlug}/projects`;
  const totals = projects.map(
    (project) => project.backlog + project.todo + project.inProgress,
  );
  const max = Math.max(1, ...totals);

  return (
    <Card className="overflow-hidden">
      <CardHeader
        title="Project workload"
        description={`${projects.length} active project${projects.length === 1 ? "" : "s"} · open tasks by stage`}
        actions={
          <Link
            href={base}
            className="flex items-center gap-1 text-[0.625rem] font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            All projects
            <ArrowRight className="size-3" />
          </Link>
        }
      />
      {projects.length > 0 ? (
        <div className="px-4 py-3.5 sm:px-5">
          <div className="mb-3 flex flex-wrap gap-x-4 gap-y-1">
            {segments.map((segment) => (
              <span
                key={segment.key}
                className="flex items-center gap-1.5 text-[0.625rem] text-muted-foreground"
              >
                <span
                  className="size-2 rounded-[2px]"
                  style={{ backgroundColor: segment.color }}
                />
                {segment.label}
              </span>
            ))}
          </div>
          <ul className="space-y-1">
            {projects.map((project, index) => {
              const total = totals[index]!;
              const breakdown = segments
                .map((segment) => `${project[segment.key]} ${segment.label.toLowerCase()}`)
                .join(", ");
              return (
                <li key={project.id}>
                  <Link
                    href={`${base}/${project.key}`}
                    className="group -mx-2 grid grid-cols-[minmax(0,7rem)_minmax(0,1fr)_2rem] sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)_2rem] items-center gap-3 rounded-md px-2 py-1.5 transition-colors hover:bg-muted/35"
                    title={`${project.name}: ${breakdown}`}
                  >
                    <span className="flex min-w-0 items-center gap-1.5">
                      <span
                        className="size-1.5 shrink-0 rounded-full"
                        style={{ backgroundColor: project.color }}
                      />
                      <span className="truncate text-[0.7188rem] font-medium">
                        {project.name}
                      </span>
                    </span>
                    <span
                      className="flex h-2.5 overflow-hidden rounded-full bg-muted/60"
                      role="img"
                      aria-label={`${project.name}: ${breakdown}`}
                    >
                      <span
                        className="flex h-full gap-px"
                        style={{ width: `${(total / max) * 100}%` }}
                      >
                        {segments.map((segment) =>
                          project[segment.key] > 0 ? (
                            <span
                              key={segment.key}
                              className="h-full"
                              style={{
                                flexGrow: project[segment.key],
                                backgroundColor: segment.color,
                              }}
                            />
                          ) : null,
                        )}
                      </span>
                    </span>
                    <span className="text-right text-[0.6875rem] text-muted-foreground tabular-nums">
                      {total}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        <EmptyState
          icon={FolderKanban}
          title="No active projects"
          description="Create a project to see its open work broken down here."
          className="py-10"
        />
      )}
    </Card>
  );
}
