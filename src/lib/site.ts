import type { Metadata } from "next";

export const SITE_NAME = "GGShard";
/** Invite to the GGShard community Discord. */
export const DISCORD_URL = "https://discord.gg/nxeWUY2C2R";

export const DEFAULT_TITLE = "GGShard: top RedM, FiveM, Rust, DayZ, Valheim and 7 Days to Die community servers";
export const DEFAULT_DESCRIPTION =
  "Live rankings of community servers for RedM (Red Dead Redemption 2), FiveM (GTA V), Rust, DayZ, Valheim and 7 Days to Die, ordered by players online.";

/** The canonical public domain. ggshard.com (no www) is the one search engines should index. */
export const PRODUCTION_URL = "https://ggshard.com";

/**
 * The site's public origin, used for canonical URLs, Open Graph, the sitemap and robots.txt.
 * NEXT_PUBLIC_SITE_URL overrides it. Production builds always use PRODUCTION_URL, so canonical links
 * never point at the old vercel.app address or at a www/apex redirect. Previews use their own
 * production alias (they're noindex anyway), and local builds use localhost.
 */
export const SITE_URL = (() => {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_ENV === "production" && PRODUCTION_URL) ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`) ||
    "http://localhost:3000";
  return raw.replace(/\/+$/, "");
})();

/** Only the production deployment should be indexed; previews and local builds stay out of search. */
export const INDEXABLE = process.env.VERCEL_ENV ? process.env.VERCEL_ENV === "production" : process.env.NODE_ENV === "production";

export function absoluteUrl(path = "/") {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

/** Trim text to a search-snippet length on a word boundary. */
export function clip(text: string, max = 160) {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max * 0.6)).replace(/[\s,.;:–-]+$/, "")}…`;
}

/** Title, description, canonical URL and matching Open Graph / Twitter tags for one page. */
export function pageMetadata({ title, description, path }: { title: string; description: string; path: string }): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: SITE_NAME, url: path, title, description },
    twitter: { card: "summary_large_image", title, description },
  };
}

/** Serialise JSON-LD for a <script type="application/ld+json">, escaping "<" so names can't break out. */
export function jsonLd(data: unknown) {
  return { __html: JSON.stringify(data).replace(/</g, "\\u003c") };
}
