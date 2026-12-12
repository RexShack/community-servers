"use client";
/* eslint-disable @next/next/no-img-element */
import { useState } from "react";

export function ServerIcon({ src, name, size = 44 }: { src: string | null; name: string; size?: number }) {
  const [failed, setFailed] = useState(false);
  const letter = (name.match(/[a-z0-9]/i)?.[0] ?? Array.from(name.trim())[0] ?? "?").toUpperCase();
  return (
    <div
      className="relative shrink-0 overflow-hidden rounded-lg border border-border bg-surface-3"
      style={{ width: size, height: size }}
    >
      <span className="absolute inset-0 grid place-items-center font-semibold text-muted" style={{ fontSize: size / 2.4 }}>
        {letter}
      </span>
      {src && !failed && (
        <img
          src={src}
          alt=""
          width={size}
          height={size}
          loading="lazy"
          onError={() => setFailed(true)}
          ref={(el) => {
            // The image can fail before hydration attaches onError.
            if (el && el.complete && el.naturalWidth === 0) setFailed(true);
          }}
          className="relative h-full w-full object-cover"
          referrerPolicy="no-referrer"
        />
      )}
    </div>
  );
}
