import { describe, expect, it } from "vitest";

import {
  buildProjectViewQuery,
  cleanTaskFilters,
  countTaskFilters,
  hasTaskFilters,
  isUuid,
  myTasksHref,
  parseMyTasksParams,
  parseProjectTaskViewParams,
  projectViewHref,
} from "@/lib/task-view";

const STATUS = "3f2b8c1e-4d5a-4b6c-8d7e-9f0a1b2c3d4e";
const LABEL = "a1b2c3d4-e5f6-4a7b-9c8d-0e1f2a3b4c5d";

describe("isUuid", () => {
  it("accepts UUIDs and rejects everything else", () => {
    expect(isUuid(STATUS)).toBe(true);
    expect(isUuid("not-a-uuid")).toBe(false);
    expect(isUuid("")).toBe(false);
    expect(isUuid(undefined)).toBe(false);
    expect(isUuid(`${STATUS}'; drop table tasks;--`)).toBe(false);
  });
});

describe("parseProjectTaskViewParams", () => {
  it("falls back to defaults for missing or unknown values", () => {
    expect(parseProjectTaskViewParams({})).toEqual({
      view: "list",
      sort: "manual",
      filters: {},
      savedId: null,
    });
    expect(
      parseProjectTaskViewParams({ view: "gantt", sort: "random" }, "board"),
    ).toMatchObject({ view: "board", sort: "manual" });
  });

  it("keeps only valid filters", () => {
    const parsed = parseProjectTaskViewParams({
      view: "timeline",
      sort: "due_asc",
      assignee: "user-1",
      status: STATUS,
      priority: "urgent",
      label: "nope",
      due: "week",
      saved: "view-1",
    });
    expect(parsed).toEqual({
      view: "timeline",
      sort: "due_asc",
      filters: {
        assignee: "user-1",
        status: STATUS,
        priority: "urgent",
        due: "week",
      },
      savedId: "view-1",
    });
  });

  it("ignores invalid priority, due and status values", () => {
    const { filters } = parseProjectTaskViewParams({
      priority: "critical",
      due: "yesterday",
      status: "done",
    });
    expect(filters).toEqual({});
  });

  it("uses the first value of repeated params", () => {
    const { view, filters } = parseProjectTaskViewParams({
      view: ["board", "list"],
      label: [LABEL, "other"],
    });
    expect(view).toBe("board");
    expect(filters.label).toBe(LABEL);
  });
});

describe("filter helpers", () => {
  it("counts and cleans filters", () => {
    expect(hasTaskFilters({})).toBe(false);
    expect(hasTaskFilters({ priority: "high" })).toBe(true);
    expect(countTaskFilters({ priority: "high", due: "today" })).toBe(2);
    expect(
      cleanTaskFilters({ assignee: "", status: undefined, priority: "low" }),
    ).toEqual({ priority: "low" });
  });
});

describe("buildProjectViewQuery / projectViewHref", () => {
  it("round-trips through parseProjectTaskViewParams", () => {
    const input = {
      view: "board" as const,
      sort: "priority" as const,
      filters: { status: STATUS, priority: "high" as const, due: "overdue" as const },
    };
    const query = buildProjectViewQuery(input);
    const parsed = parseProjectTaskViewParams(
      Object.fromEntries(new URLSearchParams(query)),
    );
    expect(parsed).toMatchObject(input);
  });

  it("omits the default sort", () => {
    expect(
      buildProjectViewQuery({ view: "list", sort: "manual", filters: {} }),
    ).toBe("view=list");
  });

  it("uses only the saved view id when one is set", () => {
    expect(
      buildProjectViewQuery({
        view: "list",
        sort: "priority",
        filters: { priority: "high" },
        savedId: "abc",
      }),
    ).toBe("view=list&saved=abc");
  });

  it("builds an href on the base path", () => {
    expect(
      projectViewHref("/w/acme/projects/WEB", {
        view: "board",
        sort: "manual",
        filters: {},
      }),
    ).toBe("/w/acme/projects/WEB?view=board");
  });
});

describe("parseMyTasksParams / myTasksHref", () => {
  it("defaults to soonest due date with no filters", () => {
    expect(parseMyTasksParams({})).toEqual({ filters: {}, sort: "due_asc" });
    expect(myTasksHref("/my-tasks", { filters: {}, sort: "due_asc" })).toBe(
      "/my-tasks",
    );
  });

  it("drops unknown values", () => {
    expect(
      parseMyTasksParams({
        project: "nope",
        status: "x".repeat(41),
        priority: "critical",
        due: "yesterday",
        created: "year",
        updated: "constructor",
        sort: "random",
      }),
    ).toEqual({ filters: {}, sort: "due_asc" });
  });

  it("round-trips every filter and the sort", () => {
    const input = {
      filters: {
        project: STATUS,
        status: "In review & QA",
        priority: "high" as const,
        due: "week" as const,
        created: "month" as const,
        updated: "today" as const,
      },
      sort: "title_asc" as const,
    };
    const href = myTasksHref("/my-tasks", input);
    expect(
      parseMyTasksParams(
        Object.fromEntries(new URLSearchParams(href.split("?")[1])),
      ),
    ).toEqual(input);
  });
});
