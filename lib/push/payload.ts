export type EpisodePushItem = {
  seriesTitle: string;
  seriesSlug: string;
  seasonNumber: number;
  episodeNumber: number;
};

export type PushPayload = {
  title: string;
  body: string;
  url: string;
  tag: string;
};

/**
 * Um push por usuario por rodada do cron, mesmo com varios episodios novos:
 * 1 episodio mostra a serie/episodio; varios viram resumo. Nunca spammar
 * um push por episodio.
 */
export function buildEpisodePushPayload(items: EpisodePushItem[]): PushPayload | null {
  if (items.length === 0) {
    return null;
  }

  if (items.length === 1) {
    const [item] = items;
    const code = `S${String(item.seasonNumber).padStart(2, "0")}E${String(item.episodeNumber).padStart(2, "0")}`;
    return {
      title: `Episódio novo de ${item.seriesTitle}`,
      body: `${code} já está disponível. Toque para ver onde parou.`,
      url: `/series/${item.seriesSlug}`,
      tag: `episode-${item.seriesSlug}-${code}`
    };
  }

  const seriesCount = new Set(items.map((item) => item.seriesSlug)).size;
  return {
    title: `${items.length} episódios novos para você`,
    body:
      seriesCount === 1
        ? `Novos episódios de ${items[0].seriesTitle} já estão disponíveis.`
        : `Episódios novos em ${seriesCount} séries que você acompanha.`,
    url: "/calendar",
    tag: "episodes-daily"
  };
}
