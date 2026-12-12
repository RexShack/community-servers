import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono, Rye } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const display = Rye({ variable: "--font-display", subsets: ["latin"], weight: "400" });

export const metadata: Metadata = {
  title: {
    default: "Server Ranks: top RedM and FiveM community servers",
    template: "%s · Server Ranks",
  },
  description:
    "Live rankings of community roleplay servers for RedM (Red Dead Redemption 2) and FiveM (GTA V), ordered by players online.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${display.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans">
        <header className="border-b border-border/70 bg-background/80 backdrop-blur sticky top-0 z-20">
          <nav className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-3">
            <Link href="/" className="flex items-center gap-2">
              <span className="grid h-8 w-8 place-items-center rounded-md bg-accent font-display text-lg text-black">
                ★
              </span>
              <span className="font-display text-xl tracking-wide">Server Ranks</span>
            </Link>
            <div className="flex items-center gap-1 text-sm">
              <Link href="/redm" className="rounded-md px-3 py-1.5 text-muted hover:bg-surface hover:text-foreground">
                RedM
              </Link>
              <Link href="/fivem" className="rounded-md px-3 py-1.5 text-muted hover:bg-surface hover:text-foreground">
                FiveM
              </Link>
            </div>
          </nav>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="border-t border-border/70 py-8 text-center text-xs text-muted">
          <p>
            Live data from the public Cfx.re server list, refreshed every few minutes. Not affiliated with
            Cfx.re, Rockstar Games or Take-Two.
          </p>
        </footer>
      </body>
    </html>
  );
}
