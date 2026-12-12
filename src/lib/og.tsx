// Shared layout for the generated Open Graph / Twitter card images (1200×630).
/* eslint-disable @next/next/no-img-element */
import { ImageResponse } from "next/og";

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_CONTENT_TYPE = "image/png";

const BG = "#0b0c0e";
const SITE_ACCENT = "#e8833a";

type Stat = { label: string; value: string };

export function ogImage({
  eyebrow,
  title,
  subtitle,
  accent = SITE_ACCENT,
  stats = [],
  icon,
  letter,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  accent?: string;
  stats?: Stat[];
  /** Data URL of a PNG/JPEG icon. */
  icon?: string | null;
  /** Shown in a tile when there's no icon. */
  letter?: string;
}) {
  const titleSize = title.length > 60 ? 52 : title.length > 36 ? 62 : 76;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: `linear-gradient(135deg, ${accent}40 0%, ${BG} 55%)`,
          backgroundColor: BG,
          color: "#f4f4f5",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 14,
              background: SITE_ACCENT,
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "center",
              gap: 6,
              paddingBottom: 12,
            }}
          >
            <div style={{ width: 9, height: 15, borderRadius: 2, background: BG }} />
            <div style={{ width: 9, height: 32, borderRadius: 2, background: BG }} />
            <div style={{ width: 9, height: 23, borderRadius: 2, background: BG }} />
          </div>
          <div style={{ fontSize: 30, fontWeight: 700, letterSpacing: -0.5 }}>Server Ranks</div>
          <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 10, fontSize: 24, color: "#a1a1aa" }}>
            <div style={{ width: 12, height: 12, borderRadius: 6, background: accent }} />
            {eyebrow}
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 36 }}>
          {(icon || letter) && (
            <div
              style={{
                width: 148,
                height: 148,
                flexShrink: 0,
                borderRadius: 28,
                border: "2px solid #27272a",
                background: "#18181b",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                overflow: "hidden",
                fontSize: 72,
                fontWeight: 700,
                color: "#a1a1aa",
              }}
            >
              {icon ? <img src={icon} width={148} height={148} alt="" style={{ objectFit: "cover" }} /> : letter}
            </div>
          )}
          <div style={{ display: "flex", flexDirection: "column", gap: 14, flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: titleSize, fontWeight: 700, lineHeight: 1.08, letterSpacing: -1.5, display: "flex" }}>{title}</div>
            {subtitle && <div style={{ fontSize: 30, color: "#a1a1aa", display: "flex" }}>{subtitle}</div>}
          </div>
        </div>

        <div style={{ display: "flex", gap: 20 }}>
          {stats.map((s) => (
            <div
              key={s.label}
              style={{
                display: "flex",
                flexDirection: "column",
                padding: "18px 28px",
                borderRadius: 18,
                border: "2px solid #27272a",
                background: "#131417",
                minWidth: 220,
              }}
            >
              <div style={{ fontSize: 22, color: "#a1a1aa" }}>{s.label}</div>
              <div style={{ fontSize: 44, fontWeight: 700, marginTop: 4 }}>{s.value}</div>
            </div>
          ))}
        </div>
      </div>
    ),
    OG_SIZE,
  );
}

/** Fetch a remote icon as a data URL that the image renderer can draw (PNG/JPEG only), or null. */
export async function iconDataUrl(src: string | null): Promise<string | null> {
  if (!src) return null;
  try {
    const res = await fetch(src, { signal: AbortSignal.timeout(3000) });
    const type = res.headers.get("content-type")?.split(";")[0] ?? "";
    if (!res.ok || !/^image\/(png|jpeg)$/.test(type)) return null;
    const buf = await res.arrayBuffer();
    if (buf.byteLength > 1_000_000) return null;
    return `data:${type};base64,${Buffer.from(buf).toString("base64")}`;
  } catch {
    return null;
  }
}

/** Shorten a long name so it fits the card. */
export function fitTitle(name: string, max = 80) {
  return name.length > max ? `${name.slice(0, max - 1).trimEnd()}…` : name;
}
