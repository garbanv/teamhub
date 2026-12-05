import type { Metadata } from "next";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { PenTool } from "lucide-react";

import {
  Card,
  EmptyState,
  PageHeader,
  PageShell,
} from "@/components/workspace/page";
import { NewBoardButton } from "@/components/workspace/whiteboard/new-board-button";
import { requireWorkspacePage } from "@/lib/workspace-page";
import { getWhiteboards } from "@/lib/whiteboards";

export const metadata: Metadata = { title: "Whiteboards" };

export default async function WhiteboardsPage({
  params,
}: {
  params: Promise<{ workspace: string }>;
}) {
  const { workspace: slug } = await params;
  const { workspace } = await requireWorkspacePage(slug);
  const boards = await getWhiteboards(workspace.id);

  return (
    <PageShell>
      <PageHeader
        eyebrow={
          <>
            <PenTool className="size-3" />
            Workspace
          </>
        }
        title="Whiteboards"
        description="Diagrams, tables, links and images, edited together in real time."
        actions={
          <NewBoardButton workspaceId={workspace.id} workspaceSlug={workspace.slug} />
        }
      />

      {boards.length === 0 ? (
        <Card className="mt-6">
          <EmptyState
            icon={PenTool}
            title="No boards yet"
            description="Sketch a flow, map a system, or collect research on an infinite canvas."
            className="py-16"
            action={
              <NewBoardButton
                workspaceId={workspace.id}
                workspaceSlug={workspace.slug}
                variant="outline"
                label="Create your first board"
              />
            }
          />
        </Card>
      ) : (
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {boards.map((board) => (
            <Link
              key={board.id}
              href={`/w/${workspace.slug}/whiteboards/${board.id}`}
              className="group rounded-xl border border-border/70 bg-card p-4 transition-colors hover:bg-muted/30"
            >
              <div className="flex items-center gap-2">
                <span className="text-[1rem]">
                  {board.icon || <PenTool className="size-4 text-muted-foreground/60" />}
                </span>
                <span className="truncate text-[0.8125rem] font-medium">
                  {board.title}
                </span>
              </div>
              <p className="mt-3 text-[0.625rem] text-muted-foreground/60">
                Updated {formatDistanceToNow(new Date(board.updatedAt), { addSuffix: true })}
                {board.lastEditedByName ? ` by ${board.lastEditedByName}` : ""}
              </p>
            </Link>
          ))}
        </div>
      )}
    </PageShell>
  );
}
