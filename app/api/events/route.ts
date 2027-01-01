import { NextResponse } from "next/server";
import { z } from "zod";
import { getApiUser } from "@/lib/auth/server";
import { withApiObservability } from "@/lib/http/api-handler";
import { checkRateLimit, getClientIdentifier } from "@/lib/rate-limit";
import { isClientProductEventName } from "@/lib/product-analytics/events";
import { trackProductEvent } from "@/lib/product-analytics/track";

const eventSchema = z.object({
  name: z.string().min(1).max(64),
  anonymousId: z.string().min(8).max(64).optional()
});

/**
 * Recebe apenas eventos de navegador da allowlist (landing/cadastro).
 * Eventos de servidor sao gravados direto no codigo, nunca por aqui,
 * para ninguem forjar conversao.
 */
async function eventsHandler(request: Request) {
  const rateLimit = checkRateLimit("product-events", getClientIdentifier(request));
  if (!rateLimit.allowed) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  const payload = eventSchema.safeParse(await request.json().catch(() => null));
  if (!payload.success || !isClientProductEventName(payload.data.name)) {
    return NextResponse.json({ error: "invalid_event" }, { status: 400 });
  }

  const user = await getApiUser();
  await trackProductEvent({
    name: payload.data.name,
    userId: user?.id ?? null,
    anonymousId: payload.data.anonymousId ?? null
  });

  return NextResponse.json({ ok: true }, { status: 201 });
}

export const POST = withApiObservability("product-events.create", eventsHandler);
