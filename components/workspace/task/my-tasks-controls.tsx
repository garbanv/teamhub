"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Filter, SlidersHorizontal, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { priorityMeta } from "@/lib/colors";
import {
  dueFilterLabels,
  dueFilterOptions,
  myTasksHref,
  myTaskSortLabels,
  myTaskSortOptions,
  recentFilterLabels,
  recentFilterOptions,
  type MyTaskFilters,
  type MyTaskSort,
} from "@/lib/task-view";
import type { TaskPriority } from "@/lib/types";
import { cn } from "@/lib/utils";

const ANY = "__any__";

type Field = {
  key: keyof MyTaskFilters;
  label: string;
  anyLabel: string;
  /** Shown before the value in a chip when the value alone is ambiguous. */
  chipPrefix?: string;
  options: Array<{ value: string; label: string; color?: string }>;
};

export function MyTasksControls({
  basePath,
  filters,
  sort,
  projects,
  statuses,
}: {
  basePath: string;
  filters: MyTaskFilters;
  sort: MyTaskSort;
  projects: Array<{ id: string; name: string; color: string }>;
  statuses: Array<{ name: string; color: string }>;
}) {
  const router = useRouter();
  const id = React.useId();
  const [open, setOpen] = React.useState(false);
  const [draft, setDraft] = React.useState(filters);

  const recentOptions = recentFilterOptions.map((value) => ({
    value,
    label: recentFilterLabels[value],
  }));

  const fields: Field[] = [
    {
      key: "project",
      label: "Project",
      anyLabel: "Any project",
      options: projects.map((project) => ({
        value: project.id,
        label: project.name,
        color: project.color,
      })),
    },
    {
      key: "status",
      label: "Project status",
      anyLabel: "Any status",
      options: statuses.map((status) => ({
        value: status.name,
        label: status.name,
        color: status.color,
      })),
    },
    {
      key: "priority",
      label: "Priority",
      anyLabel: "Any priority",
      options: (["urgent", "high", "medium", "low", "none"] as TaskPriority[]).map(
        (value) => ({
          value,
          label: priorityMeta[value].label,
          color: priorityMeta[value].color,
        }),
      ),
    },
    {
      key: "due",
      label: "Due date",
      anyLabel: "Any due date",
      options: dueFilterOptions.map((value) => ({
        value,
        label: dueFilterLabels[value],
      })),
    },
    {
      key: "created",
      label: "Created",
      anyLabel: "Any time",
      chipPrefix: "Created",
      options: recentOptions,
    },
    {
      key: "updated",
      label: "Updated",
      anyLabel: "Any time",
      chipPrefix: "Updated",
      options: recentOptions,
    },
  ];

  const activeFields = fields.filter((field) => filters[field.key]);

  function navigate(nextFilters: MyTaskFilters, nextSort = sort) {
    router.push(myTasksHref(basePath, { filters: nextFilters, sort: nextSort }));
  }

  function openFilters() {
    setDraft(filters);
    setOpen(true);
  }

  function applyFilters(next: MyTaskFilters) {
    setOpen(false);
    navigate(next);
  }

  return (
    <div className="mt-5">
      <div className="flex flex-wrap items-center justify-end gap-1.5">
        <Button
          variant="outline"
          size="sm"
          onClick={openFilters}
          className={cn(
            "h-8",
            activeFields.length > 0 && "border-primary/30 bg-primary/5",
          )}
        >
          <SlidersHorizontal className="size-3.5" />
          Filters
          {activeFields.length > 0 && (
            <span className="ml-0.5 flex size-4 items-center justify-center rounded-full bg-primary/15 text-[0.5625rem] text-primary">
              {activeFields.length}
            </span>
          )}
        </Button>

        <Select
          value={sort}
          onValueChange={(value) => navigate(filters, value as MyTaskSort)}
        >
          <SelectTrigger
            size="sm"
            className="h-8 w-[11.5rem] text-[0.6875rem]"
            aria-label="Sort tasks"
          >
            <span className="flex min-w-0 items-center gap-1.5">
              <span className="text-[0.5625rem] font-normal text-muted-foreground/45">
                Sort
              </span>
              <SelectValue />
            </span>
          </SelectTrigger>
          <SelectContent>
            {myTaskSortOptions.map((option) => (
              <SelectItem key={option} value={option}>
                {myTaskSortLabels[option]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {activeFields.length > 0 && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          {activeFields.map((field) => {
            const option = field.options.find(
              (item) =>
                item.value.toLowerCase() === filters[field.key]?.toLowerCase(),
            );
            const label = option?.label ?? `Unknown ${field.label.toLowerCase()}`;
            const text = field.chipPrefix
              ? `${field.chipPrefix}: ${label}`
              : label;
            return (
              <button
                key={field.key}
                type="button"
                onClick={() => navigate({ ...filters, [field.key]: undefined })}
                aria-label={`Remove filter: ${text}`}
                className="flex items-center gap-1.5 rounded-md border border-border/80 bg-card px-2 py-1 text-[0.625rem] text-muted-foreground transition-colors hover:text-foreground"
              >
                {option?.color && (
                  <span
                    className="size-1.5 rounded-full"
                    style={{ backgroundColor: option.color }}
                  />
                )}
                {text}
                <X className="size-2.5 opacity-50" />
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => navigate({})}
            className="ml-0.5 text-[0.625rem] text-muted-foreground/55 underline decoration-border underline-offset-4 hover:text-foreground"
          >
            Clear all
          </button>
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-[29.375rem]">
          <DialogHeader>
            <DialogTitle>Filter tasks</DialogTitle>
            <DialogDescription>
              Narrow your tasks by project, status, priority, or date.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-3 sm:grid-cols-2">
            {fields.map((field) => (
              <div key={field.key} className="space-y-1.5">
                <Label htmlFor={`${id}-${field.key}`}>{field.label}</Label>
                <Select
                  value={draft[field.key] ?? ANY}
                  onValueChange={(value) =>
                    setDraft((current) => ({
                      ...current,
                      [field.key]: value === ANY ? undefined : value,
                    }))
                  }
                >
                  <SelectTrigger id={`${id}-${field.key}`} className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ANY}>{field.anyLabel}</SelectItem>
                    {field.options.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ))}
          </div>

          <DialogFooter className="sm:justify-between">
            <Button
              type="button"
              variant="ghost"
              onClick={() => applyFilters({})}
              className="text-muted-foreground"
            >
              Clear filters
            </Button>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setOpen(false)}
              >
                Cancel
              </Button>
              <Button type="button" onClick={() => applyFilters(draft)}>
                <Filter className="size-3.5" />
                Apply filters
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
