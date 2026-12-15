"use client";

import { useSyncExternalStore } from "react";

function subscribe(cb: () => void) {
  const t = setInterval(cb, 30_000);
  return () => clearInterval(t);
}
// Rounded to 30s so the snapshot is stable between ticks.
const getNow = () => Math.floor(Date.now() / 30_000) * 30_000;
const getServerNow = () => null;

function label(iso: string, now: number) {
  const secs = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (secs < 60) return "just now";
  const mins = Math.round(secs / 60);
  if (mins < 60) return `${mins} min ago`;
  return `${Math.round(mins / 60)} h ago`;
}

export function UpdatedAgo({ iso }: { iso: string }) {
  const now = useSyncExternalStore(subscribe, getNow, getServerNow);
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="live-dot h-1.5 w-1.5 rounded-full bg-live" />
      <span>Updated {now === null ? "recently" : label(iso, now)}</span>
    </span>
  );
}
