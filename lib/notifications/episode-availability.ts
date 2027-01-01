import { prisma } from "@/lib/db/prisma";
import { createNotification, notificationExists } from "@/lib/notifications/service";
import { buildEpisodePushPayload, type EpisodePushItem } from "@/lib/push/payload";
import { sendPushToUser } from "@/lib/push/service";

function pad(value: number) {
  return String(value).padStart(2, "0");
}

/**
 * Janela de "episodio novo": so notifica episodios lancados nos ultimos 7 dias.
 * Sem isso, quem adiciona uma serie antiga no onboarding receberia uma
 * notificacao por episodio do catalogo inteiro na primeira rodada do cron.
 */
const NEW_EPISODE_WINDOW_DAYS = 7;

/**
 * Generates NEW_EPISODE_AVAILABLE notifications for users tracking a series
 * (WATCHING or WANT_TO_WATCH) whose episodes aired recently, weren't watched
 * yet and weren't notified yet. Runs daily via /api/cron/episode-notifications
 * (and manually via `npm run notifications:episodes`). Idempotent.
 *
 * Alem da notificacao in-app, manda um unico Web Push resumido por usuario
 * (se ele tiver inscricao e o VAPID estiver configurado; senao, no-op).
 */
export async function generateNewEpisodeAvailableNotifications() {
  const now = new Date();
  const windowStart = new Date(now.getTime() - NEW_EPISODE_WINDOW_DAYS * 24 * 60 * 60 * 1000);
  const statuses = await prisma.userSeriesStatus.findMany({
    where: { state: { in: ["WATCHING", "WANT_TO_WATCH"] } },
    select: { userId: true, seriesId: true }
  });

  let created = 0;
  const pushItemsByUser = new Map<string, EpisodePushItem[]>();

  for (const status of statuses) {
    const episodes = await prisma.episode.findMany({
      where: { airedAt: { lte: now, gte: windowStart }, season: { seriesId: status.seriesId } },
      select: {
        id: true,
        number: true,
        title: true,
        season: {
          select: {
            number: true,
            series: { select: { title: true, slug: true } }
          }
        }
      }
    });

    for (const episode of episodes) {
      const progress = await prisma.userEpisodeProgress.findUnique({
        where: { userId_episodeId: { userId: status.userId, episodeId: episode.id } },
        select: { watched: true }
      });
      if (progress?.watched) continue;

      const alreadyNotified = await notificationExists({
        userId: status.userId,
        episodeId: episode.id,
        type: "NEW_EPISODE_AVAILABLE"
      });
      if (alreadyNotified) continue;

      await createNotification({
        userId: status.userId,
        type: "NEW_EPISODE_AVAILABLE",
        title: "Novo episodio disponivel",
        body: `${episode.season.series.title} S${pad(episode.season.number)}E${pad(episode.number)} - ${episode.title} ja esta disponivel.`,
        href: `/series/${episode.season.series.slug}`,
        seriesId: status.seriesId,
        episodeId: episode.id
      });
      created += 1;

      const items = pushItemsByUser.get(status.userId) ?? [];
      items.push({
        seriesTitle: episode.season.series.title,
        seriesSlug: episode.season.series.slug,
        seasonNumber: episode.season.number,
        episodeNumber: episode.number
      });
      pushItemsByUser.set(status.userId, items);
    }
  }

  for (const [userId, items] of pushItemsByUser) {
    const payload = buildEpisodePushPayload(items);
    if (payload) {
      await sendPushToUser(userId, payload).catch(() => 0);
    }
  }

  return created;
}
