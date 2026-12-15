"use client";
/* eslint-disable @next/next/no-img-element */
import { useState } from "react";

/**
 * Server logo with a letter fallback. In lists the name sits right beside it, so alt stays empty
 * (decorative); the server page passes a real alt. `priority` loads it eagerly when it's above the fold.
 */
export function ServerIcon({
  src,
  name,
  size = 44,
  alt = "",
  priority = false,
}: {
  src: string | null;
  name: string;
  size?: number;
  alt?: string;
  priority?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const letter = (name.match(/[a-z0-9]/i)?.[0] ?? Array.from(name.trim())[0] ?? "?").toUpperCase();
  return (
    <div
      className="relative shrink-0 overflow-hidden rounded-lg border border-border bg-surface-3"
      style={{ width: size, height: size }}
    >
      <span aria-hidden="true" className="absolute inset-0 grid place-items-center font-semibold text-muted" style={{ fontSize: size / 2.4 }}>
        {letter}
      </span>
      {src && !failed && (
        <img
          src={src}
          alt={alt}
          width={size}
          height={size}
          loading={priority ? "eager" : "lazy"}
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
