import { describe, expect, it } from "vitest";

import {
  createInvitationSchema,
  createTaskSchema,
  createWorkspaceSchema,
  projectKeySchema,
  safeNextPath,
  updateWorkspaceSchema,
} from "@/lib/validation";

describe("safeNextPath", () => {
  it("allows same-site paths", () => {
    expect(safeNextPath("/w/acme")).toBe("/w/acme");
    expect(safeNextPath("/w/acme/tasks/1?view=board")).toBe(
      "/w/acme/tasks/1?view=board",
    );
  });

  it("rejects empty values and anything that could leave the site", () => {
    for (const value of [
      null,
      undefined,
      "",
      "https://evil.example",
      "//evil.example",
      "/\\evil.example",
      "/\\/evil.example",
      "/\t/evil.example",
      "/\n/evil.example",
      "javascript:alert(1)",
    ]) {
      expect(safeNextPath(value), String(value)).toBeNull();
    }
  });
});

describe("projectKeySchema", () => {
  it("uppercases valid keys", () => {
    expect(projectKeySchema.parse("web")).toBe("WEB");
    expect(projectKeySchema.parse(" app2 ")).toBe("APP2");
  });

  it("rejects keys that are too short, too long or start with a digit", () => {
    for (const value of ["w", "TOOLONGKEY", "1WEB", "WE-B"]) {
      expect(projectKeySchema.safeParse(value).success, value).toBe(false);
    }
  });
});

describe("workspace schemas", () => {
  it("trims and bounds the workspace name", () => {
    expect(createWorkspaceSchema.parse({ name: "  Acme  " }).name).toBe("Acme");
    expect(createWorkspaceSchema.safeParse({ name: "A" }).success).toBe(false);
    expect(
      createWorkspaceSchema.safeParse({ name: "x".repeat(61) }).success,
    ).toBe(false);
  });

  it("requires at least one field on update", () => {
    expect(updateWorkspaceSchema.safeParse({}).success).toBe(false);
    expect(
      updateWorkspaceSchema.safeParse({ membersCanDeleteDocs: false }).success,
    ).toBe(true);
  });
});

describe("createInvitationSchema", () => {
  it("lowercases the email and defaults the role to member", () => {
    expect(createInvitationSchema.parse({ email: "Priya@Example.com" })).toEqual({
      email: "priya@example.com",
      role: "member",
    });
  });

  it("does not allow inviting someone as owner", () => {
    expect(
      createInvitationSchema.safeParse({ email: "a@example.com", role: "owner" })
        .success,
    ).toBe(false);
  });
});

describe("createTaskSchema", () => {
  const projectId = "3f2b8c1e-4d5a-4b6c-8d7e-9f0a1b2c3d4e";

  it("applies defaults", () => {
    expect(createTaskSchema.parse({ projectId, title: " Fix login " })).toMatchObject({
      title: "Fix login",
      priority: "none",
      assigneeIds: [],
      labelIds: [],
    });
  });

  it("rejects blank titles, bad dates and unknown priorities", () => {
    expect(createTaskSchema.safeParse({ projectId, title: "  " }).success).toBe(false);
    expect(
      createTaskSchema.safeParse({ projectId, title: "x", dueDate: "12/01/2026" }).success,
    ).toBe(false);
    expect(
      createTaskSchema.safeParse({ projectId, title: "x", priority: "critical" }).success,
    ).toBe(false);
  });
});
