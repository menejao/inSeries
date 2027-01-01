import { ImageResponse } from "next/og";
import { prisma } from "@/lib/db/prisma";
import { getMonthlyRecap, getYearlyRecap } from "@/lib/recap";

export const runtime = "nodejs";
export const alt = "Recap de séries no inSeries";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Card de compartilhamento do recap publico opt-in. */
export default async function SharedRecapOpenGraphImage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;

  let title = "Meu recap de séries";
  let subtitle = "Acompanhe suas séries episódio por episódio";
  let stats: { label: string; value: string }[] = [];

  try {
    const share = await prisma.recapShare.findUnique({
      where: { token },
      include: { user: { select: { username: true } } }
    });
    if (share) {
      const result =
        share.month === null
          ? await getYearlyRecap(share.userId, share.year)
          : await getMonthlyRecap(share.userId, share.year, share.month);
      if (result.enabled && result.ok) {
        title = `Recap ${result.data.label}`;
        subtitle = `de @${share.user.username} no inSeries`;
        stats = [
          { label: "Episódios", value: String(result.data.episodesWatched) },
          { label: "Horas", value: `${result.data.hoursWatched}h` },
          { label: "Séries concluídas", value: String(result.data.seriesCompletedCount) },
          ...(result.data.mostWatchedSeries
            ? [{ label: "Mais assistida", value: result.data.mostWatchedSeries.seriesTitle }]
            : [])
        ];
      }
    }
  } catch {
    // card generico abaixo
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 64,
          backgroundColor: "#0b0f1a",
          backgroundImage: "radial-gradient(circle at 85% 10%, rgba(124,58,237,0.35), transparent 55%)",
          color: "#f4f4f5",
          fontFamily: "sans-serif"
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ fontSize: 28, letterSpacing: 4, textTransform: "uppercase", color: "#a78bfa" }}>
            inSeries · Recap
          </div>
          <div style={{ fontSize: 80, fontWeight: 800, lineHeight: 1.05 }}>{title}</div>
          <div style={{ fontSize: 36, color: "#cbd5e1" }}>{subtitle}</div>
        </div>

        {stats.length > 0 ? (
          <div style={{ display: "flex", gap: 48 }}>
            {stats.map((stat) => (
              <div key={stat.label} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <div style={{ fontSize: 54, fontWeight: 800 }}>{stat.value}</div>
                <div style={{ fontSize: 26, color: "#94a3b8" }}>{stat.label}</div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ fontSize: 30, color: "#94a3b8" }}>Progresso, calendário, listas e estatísticas das suas séries.</div>
        )}
      </div>
    ),
    size
  );
}
