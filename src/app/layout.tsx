import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Chakra_Petch, Inter, Geist_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { DiscordIcon } from "@/components/discord-icon";
import { Logo } from "@/components/logo";
import { AnnouncementBanner } from "@/components/announcement-banner";
import { SiteNav, SiteNavFallback } from "@/components/site-nav";
import { UserMenu, UserMenuFallback } from "@/components/user-menu";
import { GAMES, GAME_IDS, SOURCES } from "@/lib/games";
import { DEFAULT_DESCRIPTION, DEFAULT_TITLE, DISCORD_URL, INDEXABLE, SITE_NAME, SITE_URL } from "@/lib/site";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const chakra = Chakra_Petch({ variable: "--font-chakra", subsets: ["latin"], weight: ["500", "600", "700"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  title: {
    default: DEFAULT_TITLE,
    template: `%s · ${SITE_NAME}`,
  },
  description: DEFAULT_DESCRIPTION,
  openGraph: { type: "website", siteName: SITE_NAME, title: DEFAULT_TITLE, description: DEFAULT_DESCRIPTION },
  twitter: { card: "summary_large_image", title: DEFAULT_TITLE, description: DEFAULT_DESCRIPTION },
  robots: INDEXABLE ? { index: true, follow: true, "max-image-preview": "large" } : { index: false, follow: false },
  formatDetection: { telephone: false, address: false },
};

export const viewport: Viewport = {
  themeColor: "#090a17",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${chakra.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <header className="sticky top-0 z-30 bg-background/90 backdrop-blur-md after:block after:h-px after:bg-linear-to-r after:from-accent after:via-accent-2/50 after:to-border">
          <nav className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-6 px-4 sm:h-16 sm:px-6">
            <div className="flex items-center gap-8">
              <Link href="/" className="flex items-center gap-2.5">
                <Logo className="h-10 w-10" />
                <span className="font-display text-xl font-bold">GGShard</span>
              </Link>
              <div className="hidden lg:block">
                <Suspense fallback={<SiteNavFallback />}>
                  <SiteNav />
                </Suspense>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <a
                href={DISCORD_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Join our Discord"
                className="shard flex items-center gap-2 bg-[#5865F2] px-2.5 py-2 font-display text-sm font-semibold text-white transition hover:bg-[#4752c4] [--cut:8px] xl:px-4"
              >
                <DiscordIcon className="h-5 w-5" />
                <span className="hidden xl:inline">Join our Discord</span>
              </a>
              <Suspense fallback={<UserMenuFallback />}>
                <UserMenu />
              </Suspense>
            </div>
          </nav>
          <div className="border-t border-border px-4 py-1.5 lg:hidden">
            <Suspense fallback={<SiteNavFallback />}>
              <SiteNav />
            </Suspense>
          </div>
        </header>
        <Suspense fallback={null}>
          <AnnouncementBanner />
        </Suspense>
        <main className="flex-1">{children}</main>
        <footer className="mt-16 border-t border-border bg-surface/50">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 text-sm sm:grid-cols-[2fr_1fr_1fr] sm:px-6">
            <div>
              <div className="flex items-center gap-2.5">
                <Logo className="h-8 w-8" />
                <span className="font-display text-lg font-bold">GGShard</span>
              </div>
              <p className="mt-3 max-w-sm text-muted">
                Live rankings of community servers, built from the public{" "}
                {SOURCES.map((s, i) => (
                  <span key={s.name}>
                    {i > 0 && " and "}
                    <a href={s.url} target="_blank" rel="noopener noreferrer" className="hover:text-foreground">
                      {s.name}
                    </a>
                  </span>
                ))}{" "}
                server lists and refreshed every few minutes.
              </p>
              <a
                href={DISCORD_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center gap-2 text-muted hover:text-foreground"
              >
                <DiscordIcon className="h-5 w-5" />
                Join our Discord
              </a>
            </div>
            <div>
              <p className="font-display font-semibold">Rankings</p>
              <ul className="mt-3 space-y-2 text-muted">
                {GAME_IDS.map((id) => (
                  <li key={id}>
                    <Link href={`/${id}`} className="hover:text-foreground">{GAMES[id].name} servers</Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="font-display font-semibold">Help and legal</p>
              <ul className="mt-3 space-y-2 text-muted">
                <li><Link href="/guide" className="hover:text-foreground">User guide</Link></li>
                <li><Link href="/terms" className="hover:text-foreground">Terms of Service</Link></li>
                <li><Link href="/privacy" className="hover:text-foreground">Privacy Policy</Link></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-border">
            <p className="mx-auto max-w-6xl px-4 py-5 text-xs text-subtle sm:px-6">
              Not affiliated with Cfx.re, Rockstar Games or Take-Two Interactive. Server names and images belong to
              their owners.
            </p>
          </div>
        </footer>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
