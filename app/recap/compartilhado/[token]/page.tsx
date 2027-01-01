import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { prisma } from "@/lib/db/prisma";
import { getMonthlyRecap, getYearlyRecap } from "@/lib/recap";
import type { RecapData } from "@/lib/recap/types";

async function loadSharedRecap(token: string): Promise<{ username: string; recap: RecapData } | null> {
  const share = await prisma.recapShare.findUnique({
    where: { token },
    include: { user: { select: { id: true, username: true, name: true } } }
  });
  if (!share) return null;

  const result =
    share.month === null
      ? await getYearlyRecap(share.userId, share.year)
      : await getMonthlyRecap(share.userId, share.year, share.month);

  if (!result.enabled || !result.ok) return null;
  return { username: share.user.username, recap: result.data };
}

export async function generateMetadata({ params }: { params: Promise<{ token: string }> }): Promise<Metadata> {
  const { token } = await params;
  const shared = await loadSharedRecap(token).catch(() => null);

  if (!shared) {
    return { title: "Recap", robots: { index: false, follow: false } };
  }

  const title = `Recap ${shared.recap.label} de @${shared.username}`;
  const description = `${shared.recap.episodesWatched} episódios, ${shared.recap.hoursWatched}h assistidas e ${shared.recap.seriesCompletedCount} séries concluídas no inSeries.`;

  return {
    title,
    description,
    openGraph: { type: "website", locale: "pt_BR", siteName: "inSeries", title: `${title} · inSeries`, description },
    twitter: { card: "summary_large_image", title: `${title} · inSeries`, description }
  };
}

/**
 * Recap publico opt-in: so existe se o dono publicou o link em
 * /api/recap/share-link, e some na hora se ele revogar.
 */
export default async function SharedRecapPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const shared = await loadSharedRecap(token).catch(() => null);

  if (!shared) {
    notFound();
  }

  const { username, recap } = shared;
  const topGenre = recap.genres.ranking[0]?.genre;

  const stats = [
    { label: "Episódios assistidos", value: String(recap.episodesWatched) },
    { label: "Horas assistidas", value: `${recap.hoursWatched}h` },
    { label: "Séries acompanhadas", value: String(recap.seriesWatchedCount) },
    { label: "Séries concluídas", value: String(recap.seriesCompletedCount) },
    { label: "Dias ativos", value: String(recap.activeDays) },
    { label: "Maior sequência", value: `${recap.longestStreakDays} dias` }
  ];

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-10">
      <header className="space-y-2 text-center">
        <p className="eyebrow">inSeries · Recap</p>
        <h1 className="section-title">
          {recap.label} de @{username}
        </h1>
        {recap.mostWatchedSeries && (
          <p className="section-copy">
            Série mais assistida: <strong>{recap.mostWatchedSeries.seriesTitle}</strong> (
            {recap.mostWatchedSeries.episodeCount} episódios)
            {topGenre ? <> · gênero favorito: {topGenre}</> : null}
          </p>
        )}
      </header>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {stats.map((stat) => (
          <Card key={stat.label} className="text-center">
            <p className="text-3xl font-semibold text-ink">{stat.value}</p>
            <p className="mt-1 text-sm text-muted">{stat.label}</p>
          </Card>
        ))}
      </div>

      {recap.seriesCompleted.length > 0 && (
        <Card className="space-y-2">
          <h2 className="text-lg font-semibold text-ink">Séries concluídas no período</h2>
          <p className="section-copy">{recap.seriesCompleted.slice(0, 12).join(" · ")}</p>
        </Card>
      )}

      <div className="text-center">
        <Link href="/register" className={buttonVariants({ size: "lg" })}>
          Criar meu recap no inSeries
        </Link>
      </div>
    </div>
  );
}
