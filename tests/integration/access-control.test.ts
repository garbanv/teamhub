import { randomUUID } from "node:crypto";

import { beforeAll, describe, expect, it } from "vitest";

import * as acceptInvite from "@/app/api/invitations/[token]/accept/route";
import * as fileRoute from "@/app/api/workspaces/[id]/docs/files/[fileId]/route";
import * as docPages from "@/app/api/workspaces/[id]/docs/pages/route";
import * as invitations from "@/app/api/workspaces/[id]/invitations/route";
import * as member from "@/app/api/workspaces/[id]/members/[membershipId]/route";
import * as projects from "@/app/api/workspaces/[id]/projects/route";
import * as workspace from "@/app/api/workspaces/[id]/route";
import * as tasks from "@/app/api/workspaces/[id]/tasks/route";
import * as task from "@/app/api/workspaces/[id]/tasks/[taskId]/route";
import { query } from "@/lib/db";
import { storeWorkspaceFile } from "@/lib/docs";
import type { SessionUser } from "@/lib/types";
import { createWorkspace } from "@/lib/workspaces";

import { call, createUser, signInAs } from "./helpers";

type World = {
  owner: SessionUser;
  admin: SessionUser;
  memberUser: SessionUser;
  outsider: SessionUser;
  workspaceId: string;
  otherWorkspaceId: string;
  projectId: string;
  taskId: string;
  otherTaskId: string;
  fileId: string;
  memberMembershipId: string;
  ownerMembershipId: string;
};

let w: World;

async function addMember(workspaceId: string, user: SessionUser, role: string) {
  const { rows } = await query<{ id: string }>(
    "insert into workspace_members (workspace_id, user_id, role) values ($1, $2, $3) returning id",
    [workspaceId, user.id, role],
  );
  return rows[0]!.id;
}

async function createProjectAndTask(user: SessionUser, workspaceId: string, key: string) {
  signInAs(user);
  const project = await call(projects.POST, { id: workspaceId }, {
    method: "POST",
    body: { name: `Project ${key}`, key },
  });
  expect(project.status).toBe(201);
  const created = await call(tasks.POST, { id: workspaceId }, {
    method: "POST",
    body: { projectId: project.json.project.id, title: `Task in ${key}` },
  });
  expect(created.status).toBe(201);
  return { projectId: project.json.project.id as string, taskId: created.json.task.id as string };
}

beforeAll(async () => {
  const owner = await createUser("Owner");
  const admin = await createUser("Admin");
  const memberUser = await createUser("Member");
  const outsider = await createUser("Outsider");

  const ws = await createWorkspace(owner.id, "Acme");
  const other = await createWorkspace(outsider.id, "Other Co");
  await addMember(ws.id, admin, "admin");
  const memberMembershipId = await addMember(ws.id, memberUser, "member");
  const { rows } = await query<{ id: string }>(
    "select id from workspace_members where workspace_id = $1 and user_id = $2",
    [ws.id, owner.id],
  );

  const main = await createProjectAndTask(owner, ws.id, "WEB");
  const elsewhere = await createProjectAndTask(outsider, other.id, "OTH");

  const fileId = await storeWorkspaceFile({
    workspaceId: ws.id,
    userId: owner.id,
    name: "secret.html",
    mimeType: "text/html",
    data: Buffer.from("<script>alert(1)</script>"),
  });

  w = {
    owner,
    admin,
    memberUser,
    outsider,
    workspaceId: ws.id,
    otherWorkspaceId: other.id,
    projectId: main.projectId,
    taskId: main.taskId,
    otherTaskId: elsewhere.taskId,
    fileId,
    memberMembershipId,
    ownerMembershipId: rows[0]!.id,
  };
});

describe("signed-out requests", () => {
  it("are rejected with 401", async () => {
    signInAs(null);
    const res = await call(projects.GET, { id: w.workspaceId });
    expect(res.status).toBe(401);
  });
});

describe("people outside the workspace", () => {
  it("cannot list projects, tasks or docs", async () => {
    signInAs(w.outsider);
    for (const handler of [projects.GET, docPages.GET]) {
      expect((await call(handler, { id: w.workspaceId })).status).toBe(404);
    }
    const res = await call(tasks.GET, { id: w.workspaceId }, {
      search: `?projectId=${w.projectId}&view=project`,
    });
    expect(res.status).toBe(404);
  });

  it("cannot read, edit or delete a task", async () => {
    signInAs(w.outsider);
    const params = { id: w.workspaceId, taskId: w.taskId };
    expect((await call(task.GET, params)).status).toBe(404);
    expect(
      (await call(task.PATCH, params, { method: "PATCH", body: { title: "pwned" } })).status,
    ).toBe(404);
    expect((await call(task.DELETE, params, { method: "DELETE" })).status).toBe(404);
  });

  it("cannot download workspace files", async () => {
    signInAs(w.outsider);
    const res = await call(fileRoute.GET, { id: w.workspaceId, fileId: w.fileId });
    expect(res.status).toBe(404);
  });

  it("cannot create content or invite people", async () => {
    signInAs(w.outsider);
    const project = await call(projects.POST, { id: w.workspaceId }, {
      method: "POST",
      body: { name: "Intruder", key: "BAD" },
    });
    expect(project.status).toBe(404);
    const invite = await call(invitations.POST, { id: w.workspaceId }, {
      method: "POST",
      body: { email: "friend@example.com" },
    });
    expect(invite.status).toBe(404);
  });
});

describe("cross-workspace IDs", () => {
  it("do not expose a task from another workspace", async () => {
    signInAs(w.memberUser);
    const params = { id: w.workspaceId, taskId: w.otherTaskId };
    expect((await call(task.GET, params)).status).toBe(404);
    expect(
      (await call(task.PATCH, params, { method: "PATCH", body: { title: "pwned" } })).status,
    ).toBe(404);
  });

  it("do not let a member delete another workspace's task", async () => {
    signInAs(w.owner);
    const res = await call(task.DELETE, { id: w.workspaceId, taskId: w.otherTaskId }, {
      method: "DELETE",
    });
    expect(res.status).toBe(404);
    const { rowCount } = await query("select 1 from tasks where id = $1", [w.otherTaskId]);
    expect(rowCount).toBe(1);
  });

  it("do not allow creating a task in another workspace's project", async () => {
    const { rows } = await query<{ id: string }>(
      "select project_id as id from tasks where id = $1",
      [w.otherTaskId],
    );
    signInAs(w.memberUser);
    const res = await call(tasks.POST, { id: w.workspaceId }, {
      method: "POST",
      body: { projectId: rows[0]!.id, title: "Sneaky" },
    });
    expect(res.status).toBe(404);
  });
});

describe("members", () => {
  it("can read tasks and download files safely", async () => {
    signInAs(w.memberUser);
    const res = await call(task.GET, { id: w.workspaceId, taskId: w.taskId });
    expect(res.status).toBe(200);
    expect(res.json.task.title).toBe("Task in WEB");

    const file = await call(fileRoute.GET, { id: w.workspaceId, fileId: w.fileId });
    expect(file.status).toBe(200);
    // HTML uploads must be downloaded, never rendered on the app's origin.
    expect(file.headers.get("content-disposition")).toMatch(/^attachment/);
    expect(file.headers.get("content-security-policy")).toBe("sandbox");
    expect(file.headers.get("x-content-type-options")).toBe("nosniff");
  });

  it("cannot change workspace settings, invite, or manage members", async () => {
    signInAs(w.memberUser);
    expect(
      (await call(workspace.PATCH, { id: w.workspaceId }, {
        method: "PATCH",
        body: { name: "Renamed" },
      })).status,
    ).toBe(403);
    expect(
      (await call(invitations.POST, { id: w.workspaceId }, {
        method: "POST",
        body: { email: "friend@example.com" },
      })).status,
    ).toBe(403);
    expect(
      (await call(member.PATCH, { id: w.workspaceId, membershipId: w.memberMembershipId }, {
        method: "PATCH",
        body: { role: "owner" },
      })).status,
    ).toBe(403);
  });

  it("can delete tasks only while the workspace allows it", async () => {
    const { taskId } = await createProjectAndTask(w.owner, w.workspaceId, "DEL");
    signInAs(w.owner);
    await call(workspace.PATCH, { id: w.workspaceId }, {
      method: "PATCH",
      body: { membersCanDeleteTasks: false },
    });

    signInAs(w.memberUser);
    const blocked = await call(task.DELETE, { id: w.workspaceId, taskId }, { method: "DELETE" });
    expect(blocked.status).toBe(403);

    signInAs(w.owner);
    await call(workspace.PATCH, { id: w.workspaceId }, {
      method: "PATCH",
      body: { membersCanDeleteTasks: true },
    });

    signInAs(w.memberUser);
    const allowed = await call(task.DELETE, { id: w.workspaceId, taskId }, { method: "DELETE" });
    expect(allowed.status).toBe(200);
  });
});

describe("admins", () => {
  it("can invite people but cannot change roles", async () => {
    signInAs(w.admin);
    const invite = await call(invitations.POST, { id: w.workspaceId }, {
      method: "POST",
      body: { email: `new-${randomUUID().slice(0, 8)}@example.com` },
    });
    expect(invite.status).toBe(201);

    const promote = await call(
      member.PATCH,
      { id: w.workspaceId, membershipId: w.memberMembershipId },
      { method: "PATCH", body: { role: "admin" } },
    );
    expect(promote.status).toBe(403);
  });
});

describe("owners", () => {
  it("cannot remove the last owner", async () => {
    signInAs(w.owner);
    const res = await call(
      member.DELETE,
      { id: w.workspaceId, membershipId: w.ownerMembershipId },
      { method: "DELETE" },
    );
    expect(res.status).toBe(409);
  });

  it("cannot manage members of a workspace they do not own", async () => {
    signInAs(w.owner);
    const { rows } = await query<{ id: string }>(
      "select id from workspace_members where workspace_id = $1",
      [w.otherWorkspaceId],
    );
    const res = await call(
      member.DELETE,
      { id: w.otherWorkspaceId, membershipId: rows[0]!.id },
      { method: "DELETE" },
    );
    expect(res.status).toBe(404);
  });

  it("cannot remove a member through another workspace's URL", async () => {
    signInAs(w.outsider);
    const res = await call(
      member.DELETE,
      { id: w.otherWorkspaceId, membershipId: w.memberMembershipId },
      { method: "DELETE" },
    );
    expect(res.status).toBe(404);
    const { rowCount } = await query("select 1 from workspace_members where id = $1", [
      w.memberMembershipId,
    ]);
    expect(rowCount).toBe(1);
  });
});

describe("invitations", () => {
  async function invite(email: string) {
    signInAs(w.owner);
    const res = await call(invitations.POST, { id: w.workspaceId }, {
      method: "POST",
      body: { email },
    });
    expect(res.status).toBe(201);
    return (res.json.invitation.url as string).split("/invite/")[1]!;
  }

  it("can only be accepted by the invited email address", async () => {
    const invitee = await createUser("Invitee");
    const token = await invite(invitee.email);

    signInAs(w.outsider);
    const wrong = await call(acceptInvite.POST, { token }, { method: "POST" });
    expect(wrong.status).toBe(403);

    signInAs(invitee);
    const ok = await call(acceptInvite.POST, { token }, { method: "POST" });
    expect(ok.status).toBe(200);
    expect(ok.json.workspace.workspaceSlug).toBeTruthy();
  });

  it("are single-use", async () => {
    const first = await createUser("First");
    const token = await invite(first.email);

    signInAs(first);
    expect((await call(acceptInvite.POST, { token }, { method: "POST" })).status).toBe(200);
    // Accepting again as the same person is harmless.
    expect((await call(acceptInvite.POST, { token }, { method: "POST" })).status).toBe(200);

    // Someone else re-using the link is refused, even with a matching email.
    const { rows } = await query<{ email: string }>(
      "select email from workspace_invitations where accepted_by = $1",
      [first.id],
    );
    const copycat = await createUser("Copycat");
    signInAs({ ...copycat, email: rows[0]!.email });
    expect((await call(acceptInvite.POST, { token }, { method: "POST" })).status).toBe(409);
  });

  it("reject expired and unknown tokens", async () => {
    const late = await createUser("Late");
    const token = await invite(late.email);
    await query(
      "update workspace_invitations set expires_at = now() - interval '1 minute' where email = $1",
      [late.email.toLowerCase()],
    );

    signInAs(late);
    expect((await call(acceptInvite.POST, { token }, { method: "POST" })).status).toBe(410);
    expect(
      (await call(acceptInvite.POST, { token: "not-a-real-token" }, { method: "POST" })).status,
    ).toBe(404);
  });

  it("grant the invited role only", async () => {
    const joiner = await createUser("Joiner");
    const token = await invite(joiner.email);
    signInAs(joiner);
    await call(acceptInvite.POST, { token }, { method: "POST" });
    const { rows } = await query<{ role: string }>(
      "select role from workspace_members where workspace_id = $1 and user_id = $2",
      [w.workspaceId, joiner.id],
    );
    expect(rows[0]!.role).toBe("member");
  });
});
