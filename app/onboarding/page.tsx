import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/server";
import { prisma } from "@/lib/db/prisma";
import { canUseDatabase } from "@/lib/db/health";
import { OnboardingFlow, type OnboardingSeries } from "@/components/onboarding/onboarding-flow";

export const metadata = { title: "Vamos começar" };

/**
 * Onboarding de 1 minuto para conta nova (ou antiga sem nenhuma serie).
 * Quem ja concluiu e redirecionado para o dashboard.
 */
export default async function OnboardingPage() {
  const user = await requireUser();

  const dbAvailable = await canUseDatabase();
  let series: OnboardingSeries[] = [];

  if (dbAvailable) {
    const [dbUser, rows] = await Promise.all([
      prisma.user.findUnique({ where: { id: user.id }, select: { onboardingCompletedAt: true } }),
      prisma.series.findMany({
        select: { id: true, slug: true, title: true, firstAirYear: true, posterUrl: true, genres: true },
        orderBy: [{ popularityScore: "desc" }, { voteCount: "desc" }],
        take: 24
      })
    ]);

    if (dbUser?.onboardingCompletedAt) {
      redirect("/");
    }

    series = rows.map((row: { id: string; slug: string; title: string; firstAirYear: number | null; posterUrl: string | null; genres: string[] }) => ({
      id: row.id,
      slug: row.slug,
      title: row.title,
      year: row.firstAirYear,
      posterUrl: row.posterUrl,
      genres: row.genres
    }));
  }

  const firstName = user.name.trim().split(/\s+/)[0] || user.username;
  return <OnboardingFlow series={series} firstName={firstName} />;
}
