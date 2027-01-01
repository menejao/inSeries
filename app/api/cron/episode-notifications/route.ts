import { NextResponse } from "next/server";
import { generateNewEpisodeAvailableNotifications } from "@/lib/notifications/episode-availability";
import { withApiObservability } from "@/lib/http/api-handler";
import { isAuthorizedCronRequest } from "@/lib/http/cron-auth";

/**
 * Gera notificacoes NEW_EPISODE_AVAILABLE para quem acompanha series com
 * episodios recem-lancados. Antes isso so rodava manualmente via
 * `npm run notifications:episodes`; agora e um cron diario da Vercel
 * (ver vercel.json), autenticado por CRON_SECRET e fail-closed.
 * A geracao e idempotente (nao duplica notificacao ja criada).
 */
async function cronHandler(request: Request) {
  if (!isAuthorizedCronRequest(request)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const created = await generateNewEpisodeAvailableNotifications();
  return NextResponse.json({ ok: true, created });
}

export const GET = withApiObservability("cron.episode-notifications", cronHandler);
export const maxDuration = 300;
