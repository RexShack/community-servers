/* eslint-disable @next/next/no-img-element */
export function ServerIcon({ src, name, size = 44 }: { src: string | null; name: string; size?: number }) {
  const letter = (name.match(/[a-z0-9]/i)?.[0] ?? "?").toUpperCase();
  return (
    <div
      className="relative shrink-0 overflow-hidden rounded-lg border border-border bg-surface-2"
      style={{ width: size, height: size }}
    >
      <span className="absolute inset-0 grid place-items-center font-display text-muted" style={{ fontSize: size / 2.4 }}>
        {letter}
      </span>
      {src && (
        <img
          src={src}
          alt=""
          width={size}
          height={size}
          loading="lazy"
          className="relative h-full w-full object-cover"
          referrerPolicy="no-referrer"
        />
      )}
    </div>
  );
}
