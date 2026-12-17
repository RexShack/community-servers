import type { NextConfig } from "next";

const OLD_HOSTS = ["community-servers.vercel.app", "community-servers-rexshacks-projects.vercel.app"];

// Games the site no longer ranks. Their addresses are still known to search engines.
const REMOVED_GAMES = ["dayz", "7dtd", "rust", "valheim"];

const nextConfig: NextConfig = {
  cacheComponents: true,
  // The site moved to ggshard.com. Send the old production addresses there permanently, path and
  // query kept, so old links and search results carry over. Preview URLs are left alone.
  async redirects() {
    return [
      ...OLD_HOSTS.map((host) => ({
        source: "/:path*",
        has: [{ type: "host" as const, value: host }],
        destination: "https://ggshard.com/:path*",
        permanent: true,
      })),
      ...REMOVED_GAMES.map((game) => ({ source: `/${game}/:path*`, destination: "/", permanent: true })),
    ];
  },
  // Stop other sites framing pages with boost, review and admin buttons (clickjacking). The
  // /embed widgets are the exception: owners put them on their own sites, and they only link out.
  async headers() {
    return [
      {
        source: "/:path((?!embed/).*)",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
