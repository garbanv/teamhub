import { describe, expect, it } from "vitest";

import { canDeleteContent, canManageWorkspace, isOwner } from "@/lib/permissions";

describe("permissions", () => {
  it("lets only admins and owners manage a workspace", () => {
    expect(canManageWorkspace("member")).toBe(false);
    expect(canManageWorkspace("admin")).toBe(true);
    expect(canManageWorkspace("owner")).toBe(true);
  });

  it("lets members delete content only when the workspace allows it", () => {
    expect(canDeleteContent("member", false)).toBe(false);
    expect(canDeleteContent("member", true)).toBe(true);
    expect(canDeleteContent("admin", false)).toBe(true);
    expect(canDeleteContent("owner", false)).toBe(true);
  });

  it("identifies owners", () => {
    expect(isOwner("owner")).toBe(true);
    expect(isOwner("admin")).toBe(false);
    expect(isOwner("member")).toBe(false);
  });
});
