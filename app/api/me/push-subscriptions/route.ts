import { NextResponse } from "next/server";
import { z } from "zod";

import { requireApiUser, routeError } from "@/lib/api";
import { deletePushSubscription, savePushSubscription } from "@/lib/push";

export const runtime = "nodejs";

const subscriptionSchema = z.object({
  endpoint: z.url().max(2000),
  keys: z.object({
    p256dh: z.string().min(1).max(200),
    auth: z.string().min(1).max(100),
  }),
});

const deleteSchema = z.object({ endpoint: z.url().max(2000) });

export async function POST(request: Request) {
  try {
    const user = await requireApiUser();
    const subscription = subscriptionSchema.parse(await request.json());
    await savePushSubscription(
      user.id,
      subscription,
      request.headers.get("user-agent"),
    );
    return NextResponse.json({ ok: true });
  } catch (error) {
    return routeError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await requireApiUser();
    const { endpoint } = deleteSchema.parse(await request.json());
    await deletePushSubscription(user.id, endpoint);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return routeError(error);
  }
}
