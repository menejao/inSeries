import { prisma } from "@/lib/db/prisma";
import type { ProductEventName } from "@/lib/product-analytics/events";

type TrackInput = {
  name: ProductEventName;
  userId?: string | null;
  anonymousId?: string | null;
  properties?: Record<string, string | number | boolean | null>;
};

/**
 * Registra evento de funil. Best-effort: analytics nunca pode derrubar a
 * acao do usuario (cadastro, marcar episodio etc.), entao erro aqui e
 * engolido de proposito.
 */
export async function trackProductEvent(input: TrackInput): Promise<void> {
  try {
    await prisma.productEvent.create({
      data: {
        name: input.name,
        userId: input.userId ?? null,
        anonymousId: input.anonymousId ?? null,
        properties: input.properties ?? undefined
      }
    });
  } catch {
    // intencional: ver comentario acima
  }
}

/**
 * Evento "primeira vez" (ex.: first_episode_marked): so grava se o usuario
 * ainda nao tem esse evento. Retorna true se gravou agora.
 */
export async function trackFirstProductEvent(userId: string, name: ProductEventName): Promise<boolean> {
  try {
    const existing = await prisma.productEvent.findFirst({
      where: { userId, name },
      select: { id: true }
    });
    if (existing) {
      return false;
    }
    await trackProductEvent({ name, userId });
    return true;
  } catch {
    return false;
  }
}
