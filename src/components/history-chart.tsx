"use client";

import { useState, useSyncExternalStore } from "react";
import { formatNumber } from "@/lib/format";

export type ChartPoint = { t: string; v: number | null };
export type ChartRange = { key: string; label: string; points: ChartPoint[]; stepMs: number; span: "hour" | "day" };

const W = 720;
const H = 200;

const noop = () => () => {};
/** True after hydration, so times can be shown in the visitor's own time zone without a mismatch. */
export function useMounted() {
  return useSyncExternalStore(noop, () => true, () => false);
}

function niceMax(v: number) {
  if (v <= 4) return 4;
  const pow = 10 ** Math.floor(Math.log10(v));
  for (const m of [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (m * pow >= v) return m * pow;
  return 10 * pow;
}

const timeFmt = new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit" });
const dayFmt = new Intl.DateTimeFormat(undefined, { weekday: "short", day: "numeric", month: "short" });
const dayTimeFmt = new Intl.DateTimeFormat(undefined, { weekday: "short", hour: "2-digit", minute: "2-digit" });

function buildModel(range: ChartRange) {
  const pts = range.points.map((p) => ({ t: new Date(p.t).getTime(), v: p.v }));
  const t0 = pts[0].t;
  const t1 = pts[pts.length - 1].t;
  const max = niceMax(Math.max(0, ...pts.map((p) => p.v ?? 0)));
  const x = (t: number) => (t1 === t0 ? 0 : ((t - t0) / (t1 - t0)) * W);
  const y = (v: number) => H - (v / max) * H;
  // Break the line where the server was offline or where samples are missing.
  const segments: { x: number; y: number }[][] = [];
  let cur: { x: number; y: number }[] = [];
  pts.forEach((p, i) => {
    const gap = i > 0 && p.t - pts[i - 1].t > range.stepMs * 2.5;
    if (p.v === null || gap) {
      if (cur.length) segments.push(cur);
      cur = [];
    }
    if (p.v !== null) cur.push({ x: x(p.t), y: y(p.v) });
  });
  if (cur.length) segments.push(cur);
  const line = segments.map((s) => (s.length === 1 ? `M${s[0].x},${s[0].y}h0.01` : `M${s.map((q) => `${q.x},${q.y}`).join("L")}`)).join("");
  const area = segments
    .filter((s) => s.length > 1)
    .map((s) => `M${s[0].x},${H}L${s.map((q) => `${q.x},${q.y}`).join("L")}L${s[s.length - 1].x},${H}Z`)
    .join("");
  return { pts, max, x, y, line, area, t0, t1 };
}

/** Line/area chart of players over time with a range switcher and a hover readout. */
export function HistoryChart({ ranges, color, unit = "players" }: { ranges: ChartRange[]; color: string; unit?: string }) {
  const usable = ranges.filter((r) => r.points.length >= 2);
  const [key, setKey] = useState(usable[0]?.key);
  const [hover, setHover] = useState<number | null>(null);
  const mounted = useMounted();
  const range = usable.find((r) => r.key === key) ?? usable[0];

  const model = range ? buildModel(range) : null;

  if (!range || !model) return null;
  const h = hover !== null ? model.pts[hover] : null;
  const fmtTick = (t: number) => (range.span === "hour" ? timeFmt.format(t) : dayFmt.format(t));
  const fmtHover = (t: number) =>
    range.key === "24h" ? timeFmt.format(t) : range.span === "hour" ? dayTimeFmt.format(t) : dayFmt.format(t);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => model.t0 + f * (model.t1 - model.t0));

  function onMove(e: React.PointerEvent<HTMLDivElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    const m = model!;
    const t = m.t0 + ((e.clientX - box.left) / box.width) * (m.t1 - m.t0);
    let best = 0;
    for (let i = 1; i < m.pts.length; i++) {
      if (Math.abs(m.pts[i].t - t) < Math.abs(m.pts[best].t - t)) best = i;
    }
    setHover(best);
  }

  return (
    <div>
      {usable.length > 1 && (
        <div className="mb-4 inline-flex rounded-lg border border-border bg-surface-2 p-0.5 text-xs" role="tablist">
          {usable.map((r) => (
            <button
              key={r.key}
              role="tab"
              aria-selected={r.key === range.key}
              onClick={() => {
                setKey(r.key);
                setHover(null);
              }}
              className={`rounded-md px-2.5 py-1 transition ${r.key === range.key ? "bg-surface-3 text-foreground" : "text-muted hover:text-foreground"}`}
            >
              {r.label}
            </button>
          ))}
        </div>
      )}
      <div className="flex gap-2">
        <div className="flex h-[200px] w-8 shrink-0 flex-col justify-between text-right font-mono text-[10px] text-subtle">
          <span className="-translate-y-1.5">{formatNumber(model.max)}</span>
          <span>{formatNumber(model.max / 2)}</span>
          <span className="translate-y-1.5">0</span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="relative h-[200px] touch-none" onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
            <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
              {[0, 0.5, 1].map((f) => (
                <line key={f} x1="0" x2={W} y1={H * f} y2={H * f} stroke="var(--border)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
              ))}
              <path d={model.area} fill={color} fillOpacity="0.12" />
              <path d={model.line} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
              {h && <line x1={model.x(h.t)} x2={model.x(h.t)} y1="0" y2={H} stroke="var(--border-strong)" strokeWidth="1" vectorEffect="non-scaling-stroke" />}
            </svg>
            {h && h.v !== null && (
              <span
                className="pointer-events-none absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-surface"
                style={{ left: `${(model.x(h.t) / W) * 100}%`, top: `${(model.y(h.v) / H) * 100}%`, background: color }}
              />
            )}
            {h && mounted && (
              <div
                className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 whitespace-nowrap rounded-md border border-border-strong bg-surface-3 px-2.5 py-1.5 text-xs shadow-lg"
                style={{ left: `${Math.min(88, Math.max(12, (model.x(h.t) / W) * 100))}%` }}
              >
                <div className="text-subtle">{fmtHover(h.t)}</div>
                <div className="font-mono tabular-nums text-foreground">
                  {h.v === null ? "Offline" : `${formatNumber(Math.round(h.v))} ${unit}`}
                </div>
              </div>
            )}
          </div>
          <div className="mt-2 flex justify-between font-mono text-[10px] text-subtle">
            {ticks.map((t, i) => (
              <span key={i} className={i === 0 ? "" : i === ticks.length - 1 ? "" : "hidden sm:inline"}>
                {mounted ? fmtTick(t) : " "}
              </span>
            ))}
          </div>
        </div>
      </div>
      <table className="sr-only">
        <caption>{range.label} history</caption>
        <tbody>
          {model.pts.map((p) => (
            <tr key={p.t}>
              <td>{new Date(p.t).toISOString()}</td>
              <td>{p.v === null ? "offline" : Math.round(p.v)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Average players by hour of the day, shifted into the visitor's time zone. */
export function PeakHours({ byHourUtc, color }: { byHourUtc: (number | null)[]; color: string }) {
  const mounted = useMounted();
  const [hover, setHover] = useState<number | null>(null);
  // Whole-hour shift from UTC; before hydration show UTC.
  const shift = mounted ? Math.round(-new Date().getTimezoneOffset() / 60) : 0;
  const local = Array.from({ length: 24 }, (_, h) => byHourUtc[(((h - shift) % 24) + 24) % 24]);
  const max = Math.max(1, ...local.map((v) => v ?? 0));
  const top = local
    .map((v, h) => ({ v: v ?? -1, h }))
    .sort((a, b) => b.v - a.v)
    .filter((x) => x.v > 0)
    .slice(0, 3)
    .map((x) => x.h);
  const quiet = local.map((v, h) => ({ v: v ?? Infinity, h })).sort((a, b) => a.v - b.v)[0];
  const hh = (h: number) => `${String(h).padStart(2, "0")}:00`;
  const shown = hover ?? null;

  return (
    <div>
      <div className="relative flex h-28 items-end gap-[2px]" onPointerLeave={() => setHover(null)}>
        {local.map((v, h) => (
          <div key={h} className="flex h-full flex-1 items-end" onPointerEnter={() => setHover(h)}>
            <div
              className="w-full rounded-t-[3px] transition-opacity"
              style={{
                height: v === null ? 2 : `${Math.max(2, (v / max) * 100)}%`,
                background: v === null ? "var(--surface-3)" : color,
                opacity: shown === null ? (top.includes(h) ? 1 : 0.45) : shown === h ? 1 : 0.3,
              }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex justify-between font-mono text-[10px] text-subtle">
        <span>00</span>
        <span>06</span>
        <span>12</span>
        <span>18</span>
        <span>23</span>
      </div>
      <p className="mt-3 min-h-[2.5rem] text-xs text-muted">
        {shown !== null ? (
          <>
            <span className="font-mono text-foreground">{hh(shown)}</span>
            {" · "}
            {local[shown] === null ? "no data yet" : `${formatNumber(Math.round(local[shown]!))} players on average`}
          </>
        ) : top.length ? (
          <>
            Busiest around <span className="text-foreground">{[...top].sort((a, b) => a - b).map(hh).join(", ")}</span>
            {quiet && Number.isFinite(quiet.v) && (
              <>
                , quietest around <span className="text-foreground">{hh(quiet.h)}</span>
              </>
            )}
            {mounted ? " (your time)." : " (UTC)."}
          </>
        ) : (
          "Not enough data yet."
        )}
      </p>
    </div>
  );
}
