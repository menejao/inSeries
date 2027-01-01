import { NextResponse } from "next/server";
import { z } from "zod";
import { getApiUser } from "@/lib/auth/server";
import { prisma } from "@/lib/db/prisma";
import { withApiObservability } from "@/lib/http/api-handler";
import { getVapidPublicKey, isPushConfigured } from "@/lib/push/service";
import { trackProductEvent } from "@/lib/product-analytics/track";

const subscribeSchema = z.object({
  endpoint: z.string().url().max(2048),
  keys: z.object({
    p256dh: z.string().min(1).max(512),
    auth: z.string().min(1).max(512)
  })
});

async function statusHandler() {
  const user = await getApiUser();
  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const subscriptions = await prisma.pushSubscription.count({ where: { userId: user.id } });
  return NextResponse.json({
    data: { configured: isPushConfigured(), publicKey: getVapidPublicKey(), subscriptions }
  });
}

async function subscribeHandler(request: Request) {
  const user = await getApiUser();
  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  if (!isPushConfigured()) {
    return NextResponse.json({ error: "push_not_configured" }, { status: 503 });
  }

  const payload = subscribeSchema.safeParse(await request.json().catch(() => null));
  if (!payload.success) {
    return NextResponse.json({ error: "invalid_payload" }, { status: 400 });
  }

  await prisma.pushSubscription.upsert({
    where: { endpoint: payload.data.endpoint },
    update: { userId: user.id, p256dh: payload.data.keys.p256dh, auth: payload.data.keys.auth },
    create: {
      userId: user.id,
      endpoint: payload.data.endpoint,
      p256dh: payload.data.keys.p256dh,
      auth: payload.data.keys.auth,
      userAgent: request.headers.get("user-agent")?.slice(0, 512) ?? null
    }
  });

  await trackProductEvent({ name: "push_subscribed", userId: user.id });
  return NextResponse.json({ ok: true }, { status: 201 });
}

async function unsubscribeHandler(request: Request) {
  const user = await getApiUser();
  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const payload = z.object({ endpoint: z.string().url() }).safeParse(await request.json().catch(() => null));
  if (!payload.success) {
    return NextResponse.json({ error: "invalid_payload" }, { status: 400 });
  }

  await prisma.pushSubscription.deleteMany({
    where: { endpoint: payload.data.endpoint, userId: user.id }
  });

  return NextResponse.json({ ok: true });
}

export const GET = withApiObservability("push.status", statusHandler);
export const POST = withApiObservability("push.subscribe", subscribeHandler);
export const DELETE = withApiObservability("push.unsubscribe", unsubscribeHandler);
