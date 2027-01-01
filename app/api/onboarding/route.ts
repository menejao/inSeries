import { NextResponse } from "next/server";
import { z } from "zod";
import { getApiUser } from "@/lib/auth/server";
import { prisma } from "@/lib/db/prisma";
import { withApiObservability } from "@/lib/http/api-handler";
import { isStreamingProvider } from "@/lib/onboarding/providers";
import { trackFirstProductEvent, trackProductEvent } from "@/lib/product-analytics/track";

const onboardingSchema = z.object({
  seriesIds: z.array(z.string().min(1)).max(50).default([]),
  streamingProviders: z.array(z.string()).max(20).default([]),
  skipped: z.boolean().default(false)
});

/**
 * Conclui o onboarding de 1 minuto: series escolhidas entram como WATCHING
 * (sem sobrescrever status que o usuario ja tenha), streamings assinados sao
 * salvos no perfil e onboardingCompletedAt e marcado. Idempotente.
 */
async function onboardingHandler(request: Request) {
  const user = await getApiUser();
  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const payload = onboardingSchema.safeParse(await request.json().catch(() => null));
  if (!payload.success) {
    return NextResponse.json({ error: "invalid_payload" }, { status: 400 });
  }

  const seriesIds = [...new Set(payload.data.seriesIds)];
  const streamingProviders = [...new Set(payload.data.streamingProviders.filter(isStreamingProvider))];

  const existingSeries = seriesIds.length
    ? await prisma.series.findMany({ where: { id: { in: seriesIds } }, select: { id: true } })
    : [];

  if (existingSeries.length > 0) {
    await prisma.userSeriesStatus.createMany({
      data: existingSeries.map((series: { id: string }) => ({
        userId: user.id,
        seriesId: series.id,
        state: "WATCHING" as const,
        startedAt: new Date(),
        lastActivityAt: new Date()
      })),
      skipDuplicates: true
    });
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { onboardingCompletedAt: new Date(), streamingProviders }
  });

  await trackProductEvent({
    name: payload.data.skipped ? "onboarding_skipped" : "onboarding_completed",
    userId: user.id,
    properties: { seriesSelected: existingSeries.length, providersSelected: streamingProviders.length }
  });
  if (existingSeries.length > 0) {
    await trackFirstProductEvent(user.id, "first_series_added");
  }

  return NextResponse.json({ ok: true, added: existingSeries.length, next: "/" });
}

export const POST = withApiObservability("onboarding.complete", onboardingHandler);
