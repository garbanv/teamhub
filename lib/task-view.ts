import type { TaskPriority } from "./types";

export const projectTaskViews = ["list", "board", "timeline"] as const;
export type ProjectTaskView = (typeof projectTaskViews)[number];

export const taskSortOptions = [
  "manual",
  "due_asc",
  "due_desc",
  "priority",
  "created_desc",
  "updated_desc",
] as const;
export type TaskSortOption = (typeof taskSortOptions)[number];

export const taskSortLabels: Record<TaskSortOption, string> = {
  manual: "Manual",
  due_asc: "Due date · soonest",
  due_desc: "Due date · latest",
  priority: "Priority",
  created_desc: "Newest",
  updated_desc: "Recently updated",
};

export const dueFilterOptions = [
  "overdue",
  "today",
  "week",
  "no_date",
] as const;
export type TaskDueFilter = (typeof dueFilterOptions)[number];

export const dueFilterLabels: Record<TaskDueFilter, string> = {
  overdue: "Overdue",
  today: "Due today",
  week: "Due this week",
  no_date: "No due date",
};

export type TaskFilterState = {
  assignee?: string;
  status?: string;
  priority?: TaskPriority;
  label?: string;
  due?: TaskDueFilter;
};

export const emptyTaskFilters: TaskFilterState = {};

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuid(value: string | undefined | null) {
  return Boolean(value && uuidPattern.test(value));
}

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export function parseProjectTaskViewParams(
  searchParams: Record<string, string | string[] | undefined>,
  defaultView: ProjectTaskView = "list",
) {
  const rawView = first(searchParams.view);
  const view: ProjectTaskView = projectTaskViews.includes(
    rawView as ProjectTaskView,
  )
    ? (rawView as ProjectTaskView)
    : defaultView;

  const rawSort = first(searchParams.sort);
  const sort: TaskSortOption = taskSortOptions.includes(
    rawSort as TaskSortOption,
  )
    ? (rawSort as TaskSortOption)
    : "manual";

  const filters: TaskFilterState = {};
  const assignee = first(searchParams.assignee);
  if (assignee) filters.assignee = assignee;

  const status = first(searchParams.status);
  if (isUuid(status)) filters.status = status;

  const priority = first(searchParams.priority);
  if (
    priority &&
    ["none", "low", "medium", "high", "urgent"].includes(priority)
  ) {
    filters.priority = priority as TaskPriority;
  }

  const label = first(searchParams.label);
  if (isUuid(label)) filters.label = label;

  const due = first(searchParams.due);
  if (due && dueFilterOptions.includes(due as TaskDueFilter)) {
    filters.due = due as TaskDueFilter;
  }

  return {
    view,
    sort,
    filters,
    savedId: first(searchParams.saved) ?? null,
  };
}

export function hasTaskFilters(filters: TaskFilterState) {
  return Object.values(filters).some(Boolean);
}

export function countTaskFilters(filters: TaskFilterState) {
  return Object.values(filters).filter(Boolean).length;
}

export function cleanTaskFilters(filters: TaskFilterState): TaskFilterState {
  return Object.fromEntries(
    Object.entries(filters).filter(
      ([, value]) => value !== undefined && value !== null && value !== "",
    ),
  ) as TaskFilterState;
}

export function buildProjectViewQuery(input: {
  view: ProjectTaskView;
  filters: TaskFilterState;
  sort: TaskSortOption;
  savedId?: string | null;
}) {
  const params = new URLSearchParams();
  params.set("view", input.view);

  if (input.savedId) {
    params.set("saved", input.savedId);
    return params.toString();
  }

  const filters = cleanTaskFilters(input.filters);
  if (filters.assignee) params.set("assignee", filters.assignee);
  if (filters.status) params.set("status", filters.status);
  if (filters.priority) params.set("priority", filters.priority);
  if (filters.label) params.set("label", filters.label);
  if (filters.due) params.set("due", filters.due);
  if (input.sort !== "manual") params.set("sort", input.sort);

  return params.toString();
}

export function projectViewHref(
  basePath: string,
  input: {
    view: ProjectTaskView;
    filters: TaskFilterState;
    sort: TaskSortOption;
    savedId?: string | null;
  },
) {
  const query = buildProjectViewQuery(input);
  return query ? `${basePath}?${query}` : basePath;
}

// My Tasks ------------------------------------------------------------------

export const myTaskSortOptions = [
  "due_asc",
  "due_desc",
  "priority",
  "status",
  "project",
  "title_asc",
  "title_desc",
  "created_desc",
  "created_asc",
  "updated_desc",
  "updated_asc",
] as const;
export type MyTaskSort = (typeof myTaskSortOptions)[number];
export const defaultMyTaskSort: MyTaskSort = "due_asc";

export const myTaskSortLabels: Record<MyTaskSort, string> = {
  due_asc: "Due date · soonest",
  due_desc: "Due date · latest",
  priority: "Priority",
  status: "Status",
  project: "Project",
  title_asc: "Title · A to Z",
  title_desc: "Title · Z to A",
  created_desc: "Created · newest",
  created_asc: "Created · oldest",
  updated_desc: "Updated · newest",
  updated_asc: "Updated · oldest",
};

export const recentFilterOptions = ["today", "week", "month"] as const;
export type TaskRecentFilter = (typeof recentFilterOptions)[number];

export const recentFilterLabels: Record<TaskRecentFilter, string> = {
  today: "Today",
  week: "Last 7 days",
  month: "Last 30 days",
};

export type MyTaskFilters = {
  project?: string;
  /** Status name: every project has its own statuses, so ids don't line up. */
  status?: string;
  priority?: TaskPriority;
  due?: TaskDueFilter;
  created?: TaskRecentFilter;
  updated?: TaskRecentFilter;
};

const myTaskFilterKeys = [
  "project",
  "status",
  "priority",
  "due",
  "created",
  "updated",
] as const satisfies ReadonlyArray<keyof MyTaskFilters>;

function oneOf<T extends string>(
  options: readonly T[],
  value: string | undefined,
): T | undefined {
  return options.find((option) => option === value);
}

export function parseMyTasksParams(
  searchParams: Record<string, string | string[] | undefined>,
): { filters: MyTaskFilters; sort: MyTaskSort } {
  const project = first(searchParams.project);
  const status = first(searchParams.status)?.trim();
  const filters: MyTaskFilters = {
    project: isUuid(project) ? project : undefined,
    status: status && status.length <= 40 ? status : undefined,
    priority: oneOf<TaskPriority>(
      ["none", "low", "medium", "high", "urgent"],
      first(searchParams.priority),
    ),
    due: oneOf(dueFilterOptions, first(searchParams.due)),
    created: oneOf(recentFilterOptions, first(searchParams.created)),
    updated: oneOf(recentFilterOptions, first(searchParams.updated)),
  };
  return {
    filters: Object.fromEntries(
      Object.entries(filters).filter(([, value]) => value),
    ) as MyTaskFilters,
    sort:
      oneOf(myTaskSortOptions, first(searchParams.sort)) ?? defaultMyTaskSort,
  };
}

export function myTasksHref(
  basePath: string,
  { filters, sort }: { filters: MyTaskFilters; sort: MyTaskSort },
) {
  const params = new URLSearchParams();
  for (const key of myTaskFilterKeys) {
    const value = filters[key];
    if (value) params.set(key, value);
  }
  if (sort !== defaultMyTaskSort) params.set("sort", sort);
  const query = params.toString();
  return query ? `${basePath}?${query}` : basePath;
}
