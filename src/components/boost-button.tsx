"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useTransition } from "react";
import { boostServer } from "@/lib/boosts/actions";
import { formatNumber } from "@/lib/format";
import { FREE_BOOSTS_PER_DAY } from "@/lib/boosts/config";

type Props = {
  game: string;
  id: string;
  count: number;
  signedIn: boolean;
  enabled: boolean;
  left: number;
  givenToday: number;
  windowDays: number;
};

export function BoostIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} aria-hidden="true">
      <path fill="currentColor" d="M11.3 1.05a.75.75 0 0 1 .43.83L10.66 8h5.59a.75.75 0 0 1 .56 1.25l-8 9a.75.75 0 0 1-1.3-.63L8.59 11H3a.75.75 0 0 1-.56-1.25l8-9a.75.75 0 0 1 .86-.2Z" />
    </svg>
  );
}

export function BoostButton(p: Props) {
  const pathname = usePathname();
  const [count, setCount] = useState(p.count);
  const [left, setLeft] = useState(p.left);
  const [given, setGiven] = useState(p.givenToday);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const [pending, start] = useTransition();

  function boost() {
    setMessage(null);
    start(async () => {
      const r = await boostServer(p.game, p.id);
      if (r.ok) {
        setCount((c) => c + 1);
        setGiven((g) => g + 1);
        setLeft(r.left);
        setMessage({ text: r.left > 0 ? `Boosted! ${r.left} left today.` : "Boosted! That was your last boost for today.", error: false });
      } else {
        if (r.left !== undefined) setLeft(r.left);
        setMessage({ text: r.error, error: true });
      }
    });
  }

  const pips = Array.from({ length: FREE_BOOSTS_PER_DAY }, (_, i) => i < left);

  return (
    <section className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent">
          <BoostIcon className="h-6 w-6" />
        </span>
        <div>
          <p className="text-2xl font-semibold tabular-nums tracking-tight">
            {formatNumber(count)} <span className="text-base font-normal text-muted">{count === 1 ? "boost" : "boosts"}</span>
          </p>
          <p className="text-xs text-subtle">
            From members in the last {p.windowDays} days
            {given > 0 && <> · you gave {given} today</>}
          </p>
        </div>
      </div>
      <div className="flex flex-col items-stretch gap-2 sm:items-end">
        {!p.enabled ? (
          <p className="text-sm text-muted">Boosting is coming soon.</p>
        ) : !p.signedIn ? (
          <Link
            href={`/login?next=${encodeURIComponent(pathname)}`}
            prefetch={false}
            className="flex items-center justify-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-medium text-white transition hover:brightness-110"
          >
            <BoostIcon /> Sign in to boost
          </Link>
        ) : (
          <button
            onClick={boost}
            disabled={pending || left <= 0}
            className="flex items-center justify-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-medium text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <BoostIcon /> {pending ? "Boosting…" : left > 0 ? "Boost this server" : "No boosts left today"}
          </button>
        )}
        {p.enabled && p.signedIn && (
          <span className="flex items-center justify-center gap-1.5 text-xs text-subtle sm:justify-end" title={`${left} of ${FREE_BOOSTS_PER_DAY} free boosts left today (resets at midnight UTC)`}>
            {pips.map((on, i) => (
              <span key={i} className={`h-1.5 w-4 rounded-full ${on ? "bg-accent" : "bg-surface-3"}`} />
            ))}
            <span className="ml-1">{left} left today</span>
          </span>
        )}
        {message && (
          <p role="status" className={`text-xs ${message.error ? "text-[#f87171]" : "text-live"}`}>
            {message.text}
          </p>
        )}
      </div>
    </section>
  );
}
