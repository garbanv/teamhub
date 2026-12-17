import type { Metadata } from "next";
import Link from "next/link";
import {
  AlarmClock,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CircleCheck,
  FolderKanban,
  Rocket,
  Sparkles,
} from "lucide-react";

import { CommandTip } from "@/components/workspace/command-tip";
import { ProjectWorkloadCard } from "@/components/workspace/project-workload";
import { NewTaskButton } from "@/components/workspace/task/quick-create-task";
import { TaskRow } from "@/components/workspace/task/task-list";
import {
  Card,
  CardHeader,
  EmptyState,
  PageHeader,
  PageShell,
} from "@/components/workspace/page";
import { Badge } from "@/components/ui/badge";
import { getProjectWorkload } from "@/lib/projects";
import { getTasksForUser } from "@/lib/tasks";
import {
  getWorkspaceMembers,
  getWorkspaceOverviewCounts,
} from "@/lib/workspaces";
import { requireWorkspacePage } from "@/lib/workspace-page";
import { firstName, greeting } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Home",
};

export default async function HomePage({
  params,
}: {
  params: Promise<{ workspace: string }>;
}) {
  const { workspace: slug } = await params;
  const { user, workspace } = await requireWorkspacePage(slug);
  const [counts, members, focusTasks, workload] = await Promise.all([
    getWorkspaceOverviewCounts(workspace.id, user.id),
    getWorkspaceMembers(workspace.id),
    getTasksForUser(workspace.id, user.id, "my-tasks", 6),
    getProjectWorkload(workspace.id),
  ]);

  const base = `/w/${workspace.slug}`;
  const now = new Date();
  const dateLabel = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(now);

  const completedSteps =
    1 +
    (members.length > 1 ? 1 : 0) +
    (counts.projects > 0 ? 1 : 0);
  const setupComplete = completedSteps === 3;
  const progress = Math.round((completedSteps / 3) * 100);
  const nextSetupStep =
    members.length > 1
      ? { hint: "Next: create a project", href: `${base}/projects?new=1` }
      : { hint: "Next: invite teammates", href: `${base}/settings#members` };

  const statCards = [
    {
      label: "Assigned to me",
      value: counts.assigned,
      hint: counts.assigned === 0 ? "Nothing open" : "Open tasks",
      href: `${base}/my-tasks`,
      icon: CircleCheck,
      tone: "text-primary bg-primary/10",
    },
    {
      label: "Due this week",
      value: counts.thisWeek,
      hint: counts.thisWeek === 0 ? "Clear ahead" : "Next 7 days",
      href: `${base}/this-week`,
      icon: CalendarDays,
      tone: "text-sky-600 bg-sky-500/10 dark:text-sky-300",
    },
    {
      label: "Overdue",
      value: counts.overdue,
      hint: counts.overdue === 0 ? "All on track" : "Needs a look",
      href: `${base}/overdue`,
      icon: AlarmClock,
      tone:
        counts.overdue > 0
          ? "text-destructive bg-destructive/10"
          : "text-muted-foreground bg-muted",
    },
    {
      label: "Active projects",
      value: counts.projects,
      hint: counts.projects === 0 ? "None yet" : "In this workspace",
      href: `${base}/projects`,
      icon: FolderKanban,
      tone: "text-emerald-600 bg-emerald-500/10 dark:text-emerald-300",
    },
  ];

  return (
    <PageShell>
      <PageHeader
        eyebrow={
          <>
            <span className="size-1.5 rounded-full bg-success/80" />
            {dateLabel}
          </>
        }
        title={`${greeting(now)}, ${firstName(user.name)}`}
        description={`Here's a quiet overview of ${workspace.name} — what needs attention, and what's moving.`}
        actions={
          counts.assigned === 0 ? (
            <Badge variant="outline" className="hidden h-6 gap-1.5 sm:flex">
              <Sparkles className="size-3 text-brand" />
              You&apos;re all caught up
            </Badge>
          ) : null
        }
      />

      <div
        className={`mt-7 grid grid-cols-2 gap-2.5 ${setupComplete ? "lg:grid-cols-4" : "sm:grid-cols-3 lg:grid-cols-5"}`}
      >
        {statCards.map((stat) => (
          <Link
            key={stat.label}
            href={stat.href}
            className="group rounded-xl border border-border/80 bg-card p-3.5 shadow-[0_1px_2px_rgba(16,16,24,0.02)] transition-[border-color,box-shadow,transform] duration-150 hover:-translate-y-0.5 hover:border-border hover:shadow-[0_6px_20px_-8px_rgba(16,16,24,0.12)]"
          >
            <div className="flex items-start justify-between">
              <span
                className={`flex size-7 items-center justify-center rounded-md ${stat.tone}`}
              >
                <stat.icon className="size-3.5" />
              </span>
              <ArrowUpRight className="size-3 -translate-y-0.5 text-muted-foreground/25 transition-colors group-hover:text-muted-foreground/60" />
            </div>
            <p className="mt-3.5 text-[1.4375rem] leading-none font-semibold tracking-[-0.04em] tabular-nums">
              {stat.value}
            </p>
            <p className="mt-1.5 text-[0.7188rem] font-medium">{stat.label}</p>
            <p className="mt-0.5 text-[0.625rem] text-muted-foreground/65">
              {stat.hint}
            </p>
          </Link>
        ))}
        {!setupComplete && (
          <Link
            href={nextSetupStep.href}
            className="group rounded-xl border border-border/80 bg-card p-3.5 shadow-[0_1px_2px_rgba(16,16,24,0.02)] transition-[border-color,box-shadow,transform] duration-150 hover:-translate-y-0.5 hover:border-border hover:shadow-[0_6px_20px_-8px_rgba(16,16,24,0.12)]"
          >
            <div className="flex items-start justify-between">
              <span className="flex size-7 items-center justify-center rounded-md bg-brand/10 text-brand">
                <Rocket className="size-3.5" />
              </span>
              <ArrowUpRight className="size-3 -translate-y-0.5 text-muted-foreground/25 transition-colors group-hover:text-muted-foreground/60" />
            </div>
            <p className="mt-3.5 text-[1.4375rem] leading-none font-semibold tracking-[-0.04em] tabular-nums">
              {completedSteps}
              <span className="text-[0.875rem] text-muted-foreground/50">
                /3
              </span>
            </p>
            <p className="mt-1.5 text-[0.7188rem] font-medium">
              Workspace setup
            </p>
            <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-muted/70">
              <div
                className="h-full rounded-full bg-[linear-gradient(90deg,var(--brand),var(--primary))]"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="mt-1 text-[0.625rem] text-muted-foreground/65">
              {nextSetupStep.hint}
            </p>
          </Link>
        )}
      </div>

      <div className="mt-5">
        <ProjectWorkloadCard
          projects={workload}
          workspaceSlug={workspace.slug}
        />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-5">
          <Card className="overflow-hidden">
            <CardHeader
              title="Your focus"
              description="Open tasks assigned to you, ordered by what's due first."
              actions={
                <Link
                  href={`${base}/my-tasks`}
                  className="flex items-center gap-1 text-[0.625rem] font-medium text-muted-foreground transition-colors hover:text-foreground"
                >
                  All tasks
                  <ArrowRight className="size-3" />
                </Link>
              }
            />
            {focusTasks.length > 0 ? (
              <div className="divide-y divide-border/50">
                {focusTasks.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    workspaceSlug={workspace.slug}
                    showStatus
                    showProject
                  />
                ))}
              </div>
            ) : (
              <EmptyState
                icon={CircleCheck}
                title="Nothing on your plate"
                description="When work lands on you, it will show up here ordered by due date."
                className="py-10"
                action={<NewTaskButton variant="outline" showShortcut />}
              />
            )}
          </Card>
        </div>

        <div className="min-w-0 space-y-5">
          <CommandTip />

        </div>
      </div>
    </PageShell>
  );
}
