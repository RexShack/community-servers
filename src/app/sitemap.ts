import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import { getAllRankings } from "@/lib/servers";
import { GAME_IDS } from "@/lib/games";
import { absoluteUrl } from "@/lib/site";
import { categoriesFor, MIN_INDEXED } from "@/lib/categories";

// Home, every game page, the legal pages, and every ranked server (top 300 per game). Rebuilt hourly so servers
// that drop out of the rankings leave the sitemap too.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("hours");
  const all = await getAllRankings();
  const now = new Date();
  return [
    { url: absoluteUrl("/"), lastModified: now, changeFrequency: "hourly", priority: 1 },
    ...GAME_IDS.map((game) => ({
      url: absoluteUrl(`/${game}`),
      lastModified: now,
      changeFrequency: "hourly" as const,
      priority: 0.9,
    })),
    { url: absoluteUrl("/rising"), lastModified: now, changeFrequency: "daily" as const, priority: 0.6 },
    // Landing pages by language, framework, play style and whitelist, once they have enough servers.
    ...GAME_IDS.flatMap((game) =>
      categoriesFor(game)
        .filter((c) => all[game].servers.filter(c.match).length >= MIN_INDEXED)
        .map((c) => ({
          url: absoluteUrl(`/${game}/servers/${c.slug}`),
          lastModified: now,
          changeFrequency: "hourly" as const,
          priority: 0.8,
        })),
    ),
    { url: absoluteUrl("/guide"), changeFrequency: "monthly" as const, priority: 0.5 },
    ...["/terms", "/privacy"].map((path) => ({
      url: absoluteUrl(path),
      changeFrequency: "yearly" as const,
      priority: 0.2,
    })),
    ...GAME_IDS.flatMap((game) =>
      all[game].servers.map((s) => ({
        url: absoluteUrl(`/${game}/${encodeURIComponent(s.id)}`),
        lastModified: now,
        changeFrequency: "hourly" as const,
        priority: s.rank <= 50 ? 0.7 : 0.5,
      })),
    ),
  ];
}
