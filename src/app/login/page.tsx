import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DiscordSignIn } from "@/components/discord-sign-in";
import { BOOST_WINDOW_DAYS, FREE_BOOSTS_PER_DAY } from "@/lib/boosts/config";
import { DISCORD_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to boost and review your favourite community servers.",
  robots: { index: false },
};

export default function LoginPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <div className="panel-edge rounded-xl border border-border bg-surface p-6 sm:p-8">
        <h1 className="text-2xl font-bold">Sign in to boost and review</h1>
        <p className="mt-2 text-sm text-muted">
          Members get {FREE_BOOSTS_PER_DAY} free boosts every day. Put them all on one server or share them out. Boosts
          from the last {BOOST_WINDOW_DAYS} days decide the &ldquo;Most boosted&rdquo; ranking. You can also review servers. To boost or review you need to be in{" "}
          <a href={DISCORD_URL} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-foreground">our Discord server</a>.
        </p>
        <div className="mt-6">
          <Suspense fallback={<div className="h-11 rounded-lg bg-[#5865F2]/60" />}>
            <DiscordSignIn />
          </Suspense>
        </div>
        <p className="mt-6 text-xs leading-relaxed text-subtle">
          We use your Discord name and avatar to show who&apos;s signed in, and keep your email with your account (never
          shown or used for marketing). One account per person: boosts from brand-new Discord accounts or from many
          accounts on one network are blocked.
        </p>
        <p className="mt-3 text-xs leading-relaxed text-subtle">
          By signing in you agree to our{" "}
          <Link href="/terms" className="text-muted underline underline-offset-2 hover:text-foreground">Terms of Service</Link>{" "}
          and{" "}
          <Link href="/privacy" className="text-muted underline underline-offset-2 hover:text-foreground">Privacy Policy</Link>.
        </p>
      </div>
    </div>
  );
}
