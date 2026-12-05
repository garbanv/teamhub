import { NextResponse } from "next/server";

import { requireWorkspaceMember } from "@/lib/access";
import { requireApiUser, routeError } from "@/lib/api";
import { createWhiteboard, getWhiteboards } from "@/lib/whiteboards";
import { createWhiteboardSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireApiUser();
    const { id } = await params;
    await requireWorkspaceMember(id, user.id);
    return NextResponse.json({ boards: await getWhiteboards(id) });
  } catch (error) {
    return routeError(error);
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireApiUser();
    const { id } = await params;
    await requireWorkspaceMember(id, user.id);
    const input = createWhiteboardSchema.parse(await request.json());
    const board = await createWhiteboard({
      workspaceId: id,
      userId: user.id,
      ...input,
    });
    return NextResponse.json({ board }, { status: 201 });
  } catch (error) {
    return routeError(error);
  }
}
