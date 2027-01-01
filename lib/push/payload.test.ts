import { describe, expect, it } from "vitest";
import { buildEpisodePushPayload } from "@/lib/push/payload";

describe("buildEpisodePushPayload", () => {
  it("sem episodios nao gera push", () => {
    expect(buildEpisodePushPayload([])).toBeNull();
  });

  it("um episodio mostra serie, codigo e link da serie", () => {
    const payload = buildEpisodePushPayload([
      { seriesTitle: "Ruptura", seriesSlug: "ruptura", seasonNumber: 2, episodeNumber: 3 }
    ]);
    expect(payload?.title).toContain("Ruptura");
    expect(payload?.body).toContain("S02E03");
    expect(payload?.url).toBe("/series/ruptura");
  });

  it("varios episodios viram um resumo unico", () => {
    const payload = buildEpisodePushPayload([
      { seriesTitle: "Ruptura", seriesSlug: "ruptura", seasonNumber: 2, episodeNumber: 3 },
      { seriesTitle: "Dark", seriesSlug: "dark", seasonNumber: 1, episodeNumber: 1 },
      { seriesTitle: "Dark", seriesSlug: "dark", seasonNumber: 1, episodeNumber: 2 }
    ]);
    expect(payload?.title).toContain("3 episódios novos");
    expect(payload?.body).toContain("2 séries");
    expect(payload?.url).toBe("/calendar");
  });
});
