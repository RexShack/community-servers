import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import { getAllRankings } from "@/lib/servers";
import { GAME_IDS } from "@/lib/games";
import { absoluteUrl } from "@/lib/site";
import { categoriesFor, MIN_INDEXED } from "@/lib/categories";
import { PAGE_SIZE, pagePath } from "@/components/pagination";

// Home, every game page and its numbered pages, the legal pages, and every ranked server (top 300 per game).
// Rebuilt hourly so servers that drop out of the rankings leave the sitemap too. No lastModified: we don't track
// when a page's content really changed, and a date that is always "now" teaches search engines to ignore it.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("hours");
  const all = await getAllRankings();
  return [
    { url: absoluteUrl("/"), changeFrequency: "hourly", priority: 1 },
    ...GAME_IDS.map((game) => ({
      url: absoluteUrl(`/${game}`),
      changeFrequency: "hourly" as const,
      priority: 0.9,
    })),
    // Pages 2 onwards of each full ranking.
    ...GAME_IDS.flatMap((game) =>
      Array.from({ length: Math.max(0, Math.ceil(all[game].servers.length / PAGE_SIZE) - 1) }, (_, i) => ({
        url: absoluteUrl(pagePath(game, i + 2)),
        changeFrequency: "hourly" as const,
        priority: 0.6,
      })),
    ),
    { url: absoluteUrl("/rising"), changeFrequency: "daily" as const, priority: 0.6 },
    // Landing pages by language, framework, play style and whitelist, once they have enough servers.
    ...GAME_IDS.flatMap((game) =>
      categoriesFor(game)
        .filter((c) => all[game].servers.filter(c.match).length >= MIN_INDEXED)
        .map((c) => ({
          url: absoluteUrl(`/${game}/servers/${c.slug}`),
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
        changeFrequency: "hourly" as const,
        priority: s.rank <= 50 ? 0.7 : 0.5,
      })),
    ),
  ];
}
