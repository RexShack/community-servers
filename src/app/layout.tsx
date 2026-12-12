import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Inter, Geist_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Logo } from "@/components/logo";
import { SiteNav, SiteNavFallback } from "@/components/site-nav";
import { UserMenu, UserMenuFallback } from "@/components/user-menu";
import { GAMES, GAME_IDS, SOURCES } from "@/lib/games";
import { DEFAULT_DESCRIPTION, DEFAULT_TITLE, INDEXABLE, SITE_NAME, SITE_URL } from "@/lib/site";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  title: {
    default: DEFAULT_TITLE,
    template: "%s · Server Ranks",
  },
  description: DEFAULT_DESCRIPTION,
  openGraph: { type: "website", siteName: SITE_NAME, title: DEFAULT_TITLE, description: DEFAULT_DESCRIPTION },
  twitter: { card: "summary_large_image", title: DEFAULT_TITLE, description: DEFAULT_DESCRIPTION },
  robots: INDEXABLE ? { index: true, follow: true, "max-image-preview": "large" } : { index: false, follow: false },
  formatDetection: { telephone: false, address: false },
};

export const viewport: Viewport = {
  themeColor: "#0b0c0e",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-md">
          <nav className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6">
            <div className="flex items-center gap-8">
              <Link href="/" className="flex items-center gap-2.5">
                <Logo className="h-7 w-7" />
                <span className="text-[15px] font-semibold tracking-tight">Server Ranks</span>
              </Link>
              <div className="hidden sm:block">
                <Suspense fallback={<SiteNavFallback />}>
                  <SiteNav />
                </Suspense>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <Link href="/api/servers" prefetch={false} className="hidden text-sm text-muted hover:text-foreground md:block">
                JSON API
              </Link>
              <Suspense fallback={<UserMenuFallback />}>
                <UserMenu />
              </Suspense>
            </div>
          </nav>
          <div className="border-t border-border px-4 py-1.5 sm:hidden">
            <Suspense fallback={<SiteNavFallback />}>
              <SiteNav />
            </Suspense>
          </div>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="mt-16 border-t border-border">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 text-sm sm:grid-cols-[2fr_1fr_1fr_1fr] sm:px-6">
            <div>
              <div className="flex items-center gap-2.5">
                <Logo className="h-6 w-6" />
                <span className="font-semibold tracking-tight">Server Ranks</span>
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
            </div>
            <div>
              <p className="font-medium">Rankings</p>
              <ul className="mt-3 space-y-2 text-muted">
                {GAME_IDS.map((id) => (
                  <li key={id}>
                    <Link href={`/${id}`} className="hover:text-foreground">{GAMES[id].name} servers</Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="font-medium">Developers</p>
              <ul className="mt-3 space-y-2 text-muted">
                <li><Link href="/api/servers" prefetch={false} className="hover:text-foreground">JSON API</Link></li>
              </ul>
            </div>
            <div>
              <p className="font-medium">Legal</p>
              <ul className="mt-3 space-y-2 text-muted">
                <li><Link href="/terms" className="hover:text-foreground">Terms of Service</Link></li>
                <li><Link href="/privacy" className="hover:text-foreground">Privacy Policy</Link></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-border">
            <p className="mx-auto max-w-6xl px-4 py-5 text-xs text-subtle sm:px-6">
              Not affiliated with Cfx.re, Rockstar Games, Take-Two Interactive, Bohemia Interactive, DZSA Launcher, The Fun Pimps or Valve. Server names and images belong to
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
