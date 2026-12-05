import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { WhiteboardEditor } from "@/components/workspace/whiteboard/whiteboard-editor";
import { canDeleteContent } from "@/lib/permissions";
import { getWhiteboard } from "@/lib/whiteboards";
import { requireWorkspacePage } from "@/lib/workspace-page";

export const metadata: Metadata = { title: "Whiteboard" };

export default async function WhiteboardPage({
  params,
}: {
  params: Promise<{ workspace: string; boardId: string }>;
}) {
  const { workspace: slug, boardId } = await params;
  const { user, workspace } = await requireWorkspacePage(slug);
  const board = await getWhiteboard(workspace.id, boardId);
  if (!board) notFound();

  return (
    <WhiteboardEditor
      board={board}
      workspaceId={workspace.id}
      workspaceSlug={workspace.slug}
      currentUser={{ id: user.id, name: user.name }}
      canDelete={canDeleteContent(workspace.role, workspace.membersCanDeleteDocs)}
    />
  );
}
