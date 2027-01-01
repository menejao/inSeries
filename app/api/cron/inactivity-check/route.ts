import { NextResponse } from "next/server";
import { pauseInactiveSeriesForAllUsers } from "@/lib/progress/inactivity";
import { promoteCompletedSeriesWithNewEpisodes } from "@/lib/progress/mutations";
import { withApiObservability } from "@/lib/http/api-handler";
import { isAuthorizedCronRequest } from "@/lib/http/cron-auth";

/**
 * INSERIES-SERIES-STATUS-ENGINE-01 — daily job, same auth pattern as
 * app/api/cron/catalog-sync/route.ts (Vercel Cron, `Authorization: Bearer <CRON_SECRET>`).
 * Pauses series inactive past each user's configured threshold — never marks anything
 * Abandonada, never touches Concluida (see lib/progress/inactivity.ts).
 *
 * INSERIES-SERIES-LIBRARY-ENGINE-01 — same run also promotes Concluida -> Assistindo for
 * series that gained a newly-aired episode (see promoteCompletedSeriesWithNewEpisodes).
 */
async function cronHandler(request: Request) {
  if (!isAuthorizedCronRequest(request)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const [pauseResult, promoteResult] = await Promise.all([pauseInactiveSeriesForAllUsers(), promoteCompletedSeriesWithNewEpisodes()]);
  return NextResponse.json({ ok: true, pausedCount: pauseResult.pausedCount, promotedCount: promoteResult.promotedCount });
}

export const GET = withApiObservability("cron.inactivity-check", cronHandler);
export const maxDuration = 60;
