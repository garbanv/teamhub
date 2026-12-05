import { query } from "./db";
import { AppError } from "./errors";
import type { WhiteboardListItem } from "./types";

type BoardRow = {
  id: string;
  title: string;
  icon: string | null;
  updatedAt: Date;
  lastEditedByName: string | null;
};

function toItem(row: BoardRow): WhiteboardListItem {
  return { ...row, updatedAt: row.updatedAt.toISOString() };
}

const select = `
  select b.id, b.title, b.icon, b.updated_at as "updatedAt",
         editor.name as "lastEditedByName"
  from whiteboards b
  left join "user" editor on editor.id = b.last_edited_by
`;

export async function getWhiteboards(
  workspaceId: string,
): Promise<WhiteboardListItem[]> {
  const { rows } = await query<BoardRow>(
    `${select} where b.workspace_id = $1 and b.archived_at is null
     order by b.updated_at desc`,
    [workspaceId],
  );
  return rows.map(toItem);
}

export async function getWhiteboard(
  workspaceId: string,
  boardId: string,
): Promise<WhiteboardListItem | null> {
  const { rows } = await query<BoardRow>(
    `${select} where b.workspace_id = $1 and b.id = $2 and b.archived_at is null`,
    [workspaceId, boardId],
  );
  return rows[0] ? toItem(rows[0]) : null;
}

export async function createWhiteboard(input: {
  workspaceId: string;
  userId: string;
  title?: string;
}): Promise<WhiteboardListItem> {
  const { rows } = await query<{ id: string }>(
    `insert into whiteboards (workspace_id, title, created_by, last_edited_by)
     values ($1, $2, $3, $3) returning id`,
    [input.workspaceId, input.title || "Untitled board", input.userId],
  );
  const board = await getWhiteboard(input.workspaceId, rows[0].id);
  if (!board) throw new AppError("Could not create the board.", 500);
  return board;
}

export async function updateWhiteboard(
  workspaceId: string,
  boardId: string,
  userId: string,
  input: { title?: string; icon?: string | null },
): Promise<WhiteboardListItem> {
  const { rowCount } = await query(
    `update whiteboards set
       title = coalesce($3, title),
       icon = case when $4 then $5 else icon end,
       last_edited_by = $6
     where workspace_id = $1 and id = $2 and archived_at is null`,
    [
      workspaceId,
      boardId,
      input.title ?? null,
      input.icon !== undefined,
      input.icon ?? null,
      userId,
    ],
  );
  if (!rowCount) throw new AppError("Board not found.", 404);
  const board = await getWhiteboard(workspaceId, boardId);
  if (!board) throw new AppError("Board not found.", 404);
  return board;
}

/** Soft delete: boards are archived, not removed. */
export async function archiveWhiteboard(workspaceId: string, boardId: string) {
  const { rowCount } = await query(
    `update whiteboards set archived_at = now()
     where workspace_id = $1 and id = $2 and archived_at is null`,
    [workspaceId, boardId],
  );
  if (!rowCount) throw new AppError("Board not found.", 404);
}

export async function loadBoardState(boardId: string) {
  const { rows } = await query<{
    workspaceId: string;
    ydoc: Buffer | null;
  }>(
    `select workspace_id as "workspaceId", ydoc
     from whiteboards where id = $1 and archived_at is null`,
    [boardId],
  );
  return rows[0] ?? null;
}

export async function saveBoardState(input: {
  boardId: string;
  ydoc: Uint8Array;
  contentText: string;
  userId: string | null;
}) {
  await query(
    `update whiteboards
     set ydoc = $2, content_text = $3, last_edited_by = coalesce($4, last_edited_by)
     where id = $1`,
    [input.boardId, Buffer.from(input.ydoc), input.contentText, input.userId],
  );
}
