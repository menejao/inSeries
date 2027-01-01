import { ImageResponse } from "next/og";
import { getListWithItems } from "@/lib/social/lists";

export const runtime = "nodejs";
export const alt = "Lista de séries no inSeries";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/**
 * Card de compartilhamento da lista publica: titulo, autor e os primeiros
 * posters. Lista privada/oculta gera card generico (nunca vaza conteudo).
 */
export default async function ListOpenGraphImage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const list = await getListWithItems(id).catch(() => null);
  const isPublic = Boolean(list && list.visibility === "PUBLIC" && !list.hiddenByAdminAt);

  const title = isPublic && list ? list.title : "Listas de séries";
  const subtitle =
    isPublic && list
      ? `por @${list.user.username} · ${list.items.length} ${list.items.length === 1 ? "série" : "séries"}`
      : "Descubra e acompanhe séries no inSeries";
  const posters = isPublic && list ? list.items.map((item: { series: { posterUrl: string | null } }) => item.series.posterUrl).filter(Boolean).slice(0, 5) : [];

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
            inSeries · Lista
          </div>
          <div style={{ fontSize: 72, fontWeight: 800, lineHeight: 1.05 }}>{title}</div>
          <div style={{ fontSize: 34, color: "#cbd5e1" }}>{subtitle}</div>
        </div>

        {posters.length > 0 ? (
          <div style={{ display: "flex", gap: 20 }}>
            {posters.map((poster: string | null, index: number) => (
              <img
                key={index}
                src={poster as string}
                alt=""
                width={150}
                height={225}
                style={{ borderRadius: 16, objectFit: "cover" }}
              />
            ))}
          </div>
        ) : (
          <div style={{ fontSize: 30, color: "#94a3b8" }}>Acompanhe suas séries episódio por episódio.</div>
        )}
      </div>
    ),
    size
  );
}
