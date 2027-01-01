import type { MetadataRoute } from "next";
import { config } from "@/lib/config";
import { prisma } from "@/lib/db/prisma";
import { canUseDatabase } from "@/lib/db/health";

// Regenera no maximo 1x por dia; o catalogo muda via cron de sync.
export const revalidate = 86400;

const STATIC_ROUTES = ["", "/series", "/lists", "/apoie", "/calendar", "/feed", "/recommendations"];

// Teto de URLs por sitemap bem abaixo do limite de 50 mil do protocolo;
// series mais populares entram primeiro.
const MAX_SERIES_URLS = 5000;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = config.urls.appUrl.replace(/\/$/, "");

  const staticEntries: MetadataRoute.Sitemap = STATIC_ROUTES.map((route) => ({
    url: `${baseUrl}${route}`,
    changeFrequency: route === "" ? "daily" : "weekly",
    priority: route === "" ? 1 : 0.7
  }));

  if (!(await canUseDatabase())) {
    return staticEntries;
  }

  try {
    const series = await prisma.series.findMany({
      select: { slug: true, updatedAt: true },
      orderBy: [{ popularityScore: "desc" }, { createdAt: "desc" }],
      take: MAX_SERIES_URLS
    });

    const seriesEntries: MetadataRoute.Sitemap = series.map((item) => ({
      url: `${baseUrl}/series/${item.slug}`,
      lastModified: item.updatedAt,
      changeFrequency: "weekly",
      priority: 0.8
    }));

    return [...staticEntries, ...seriesEntries];
  } catch {
    // Sitemap nunca deve derrubar o site se o banco estiver indisponivel.
    return staticEntries;
  }
}
