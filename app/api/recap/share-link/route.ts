import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getApiUser } from "@/lib/auth/server";
import { prisma } from "@/lib/db/prisma";
import { withApiObservability } from "@/lib/http/api-handler";
import { trackProductEvent } from "@/lib/product-analytics/track";

const shareSchema = z.object({
  year: z.number().int().min(2000).max(2100),
  month: z.number().int().min(1).max(12).nullable().default(null)
});

async function findShare(userId: string, year: number, month: number | null) {
  return prisma.recapShare.findFirst({ where: { userId, year, month } });
}

function shareUrl(token: string): string {
  return `/recap/compartilhado/${token}`;
}

/** Status do compartilhamento publico do recap (opt-in, revogavel). */
async function statusHandler(request: Request) {
  const user = await getApiUser();
  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const year = Number(url.searchParams.get("year"));
  const monthParam = url.searchParams.get("month");
  const month = monthParam ? Number(monthParam) : null;
  if (!Number.isInteger(year)) {
    return NextResponse.json({ error: "invalid_year" }, { status: 400 });
  }

  const share = await findShare(user.id, year, month);
  return NextResponse.json({ data: { shared: Boolean(share), url: share ? shareUrl(share.token) : null } });
}

/** Publica o recap do periodo com token aleatorio (idempotente). */
async function createHandler(request: Request) {
  const user = await getApiUser();
  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const payload = shareSchema.safeParse(await request.json().catch(() => null));
  if (!payload.success) {
    return NextResponse.json({ error: "invalid_payload" }, { status: 400 });
  }

  const existing = await findShare(user.id, payload.data.year, payload.data.month);
  if (existing) {
    return NextResponse.json({ data: { shared: true, url: shareUrl(existing.token) } });
  }

  const share = await prisma.recapShare.create({
    data: {
      userId: user.id,
      year: payload.data.year,
      month: payload.data.month,
      token: randomBytes(24).toString("base64url")
    }
  });

  await trackProductEvent({
    name: "recap_shared",
    userId: user.id,
    properties: { year: payload.data.year, month: payload.data.month }
  });

  return NextResponse.json({ data: { shared: true, url: shareUrl(share.token) } }, { status: 201 });
}

/** Revoga o link publico do recap do periodo. */
async function deleteHandler(request: Request) {
  const user = await getApiUser();
  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const payload = shareSchema.safeParse(await request.json().catch(() => null));
  if (!payload.success) {
    return NextResponse.json({ error: "invalid_payload" }, { status: 400 });
  }

  await prisma.recapShare.deleteMany({
    where: { userId: user.id, year: payload.data.year, month: payload.data.month }
  });

  return NextResponse.json({ data: { shared: false, url: null } });
}

export const GET = withApiObservability("recap.share-link.status", statusHandler);
export const POST = withApiObservability("recap.share-link.create", createHandler);
export const DELETE = withApiObservability("recap.share-link.delete", deleteHandler);
