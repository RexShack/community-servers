import type { Metadata } from "next";
import { Suspense } from "react";
import { DiscordSignIn } from "@/components/discord-sign-in";
import { BOOST_WINDOW_DAYS, FREE_BOOSTS_PER_DAY } from "@/lib/boosts/config";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to boost your favourite community servers.",
  robots: { index: false },
};

export default function LoginPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <div className="rounded-xl border border-border bg-surface p-6 sm:p-8">
        <h1 className="text-2xl font-semibold tracking-tight">Sign in to boost servers</h1>
        <p className="mt-2 text-sm text-muted">
          Members get {FREE_BOOSTS_PER_DAY} free boosts every day. Put them all on one server or share them out. Boosts
          from the last {BOOST_WINDOW_DAYS} days decide the &ldquo;Most boosted&rdquo; ranking.
        </p>
        <div className="mt-6">
          <Suspense fallback={<div className="h-11 rounded-lg bg-[#5865F2]/60" />}>
            <DiscordSignIn />
          </Suspense>
        </div>
        <p className="mt-6 text-xs leading-relaxed text-subtle">
          We only use your Discord name and avatar to show who&apos;s signed in. One account per person: boosts from
          brand-new Discord accounts or from many accounts on one network are blocked.
        </p>
      </div>
    </div>
  );
}
