import { NextResponse } from "next/server";

import { requireDeletePermission, requireWorkspaceMember } from "@/lib/access";
import { requireApiUser, routeError } from "@/lib/api";
import { AppError } from "@/lib/errors";
import {
  archiveWhiteboard,
  getWhiteboard,
  updateWhiteboard,
} from "@/lib/whiteboards";
import { updateWhiteboardSchema } from "@/lib/validation";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string; boardId: string }> };

export async function GET(_request: Request, { params }: Ctx) {
  try {
    const user = await requireApiUser();
    const { id, boardId } = await params;
    await requireWorkspaceMember(id, user.id);
    const board = await getWhiteboard(id, boardId);
    if (!board) throw new AppError("Board not found.", 404);
    return NextResponse.json({ board });
  } catch (error) {
    return routeError(error);
  }
}

export async function PATCH(request: Request, { params }: Ctx) {
  try {
    const user = await requireApiUser();
    const { id, boardId } = await params;
    await requireWorkspaceMember(id, user.id);
    const input = updateWhiteboardSchema.parse(await request.json());
    const board = await updateWhiteboard(id, boardId, user.id, input);
    return NextResponse.json({ board });
  } catch (error) {
    return routeError(error);
  }
}

export async function DELETE(_request: Request, { params }: Ctx) {
  try {
    const user = await requireApiUser();
    const { id, boardId } = await params;
    await requireDeletePermission(id, user.id, "docs");
    await archiveWhiteboard(id, boardId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return routeError(error);
  }
}
