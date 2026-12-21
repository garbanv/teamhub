import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { buildInviteEmail, buildNotificationEmail } from "@/lib/email-templates";
import { createInviteToken, hashInviteToken, inviteUrl } from "@/lib/invitations";

const SCRIPT = '<script>alert("x")</script>';

describe("buildInviteEmail", () => {
  const email = buildInviteEmail({
    workspaceName: `Acme ${SCRIPT}`,
    inviterName: `Mallory ${SCRIPT}`,
    inviteUrl: "http://localhost:3000/invite/abc",
    expiresAt: "2026-12-28T00:00:00.000Z",
  });

  it("escapes user-controlled names in the HTML", () => {
    expect(email.html).not.toContain("<script>");
    expect(email.html).toContain("&lt;script&gt;");
  });

  it("includes the link and expiry", () => {
    expect(email.text).toContain("http://localhost:3000/invite/abc");
    expect(email.text).toContain("Dec 28, 2026");
    expect(email.html).toContain('href="http://localhost:3000/invite/abc"');
  });
});

describe("buildNotificationEmail", () => {
  const previous = process.env.BETTER_AUTH_URL;
  beforeEach(() => {
    process.env.BETTER_AUTH_URL = "https://teamhub.example.com/";
  });
  afterEach(() => {
    process.env.BETTER_AUTH_URL = previous;
  });

  it("escapes the title, body and workspace name", () => {
    const email = buildNotificationEmail({
      title: `New comment ${SCRIPT}`,
      body: `Body ${SCRIPT}`,
      recipientName: `Eve ${SCRIPT}`,
      workspaceName: `Acme ${SCRIPT}`,
      workspaceSlug: "acme",
      notificationType: "comment",
      taskId: "task-1",
    });
    expect(email.html).not.toContain("<script>");
  });

  it("links to the task on the configured app URL", () => {
    const email = buildNotificationEmail({
      title: "Assigned",
      recipientName: "Eve",
      workspaceName: "Acme",
      workspaceSlug: "acme",
      notificationType: "assigned",
      taskId: "task-1",
    });
    expect(email.text).toContain("https://teamhub.example.com/w/acme/tasks/task-1");
  });

  it("keeps subjects on one line", () => {
    const email = buildNotificationEmail({
      title: "Line one\r\nBcc: victim@example.com",
      recipientName: "Eve",
      workspaceName: "Acme",
      workspaceSlug: "acme",
      notificationType: "assigned",
    });
    expect(email.subject).not.toMatch(/[\r\n]/);
  });
});

describe("invite tokens", () => {
  it("creates unique, URL-safe tokens and hashes them deterministically", () => {
    const a = createInviteToken();
    const b = createInviteToken();
    expect(a).not.toBe(b);
    expect(a).toMatch(/^[A-Za-z0-9_-]{32}$/);
    expect(hashInviteToken(a)).toBe(hashInviteToken(a));
    expect(hashInviteToken(a)).not.toBe(a);
  });

  it("builds invite URLs without a double slash", () => {
    const previous = process.env.NEXT_PUBLIC_APP_URL;
    process.env.NEXT_PUBLIC_APP_URL = "https://teamhub.example.com/";
    expect(inviteUrl("tok")).toBe("https://teamhub.example.com/invite/tok");
    process.env.NEXT_PUBLIC_APP_URL = previous;
  });
});
