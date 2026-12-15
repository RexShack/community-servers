"use client";

import { useMounted } from "./history-chart";

const dateFmt = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", year: "numeric" });
const dayTimeFmt = new Intl.DateTimeFormat(undefined, { weekday: "short", hour: "2-digit", minute: "2-digit" });

/** A date (or weekday and time) in the visitor's time zone. Shows the UTC date until hydrated. */
export function LocalTime({ iso, withDay = false }: { iso: string; withDay?: boolean }) {
  const mounted = useMounted();
  const d = new Date(iso);
  if (!mounted) return <time dateTime={iso}>{withDay ? " " : iso.slice(0, 10)}</time>;
  return <time dateTime={iso}>{withDay ? dayTimeFmt.format(d) : dateFmt.format(d)}</time>;
}
