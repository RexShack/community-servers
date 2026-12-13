import type { NextConfig } from "next";

const OLD_HOSTS = ["community-servers.vercel.app", "community-servers-rexshacks-projects.vercel.app"];

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // The site moved to ggshard.com. Send the old production addresses there permanently, path and
  // query kept, so old links and search results carry over. Preview URLs are left alone.
  async redirects() {
    return OLD_HOSTS.map((host) => ({
      source: "/:path*",
      has: [{ type: "host" as const, value: host }],
      destination: "https://ggshard.com/:path*",
      permanent: true,
    }));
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
