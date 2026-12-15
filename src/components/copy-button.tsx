"use client";

import { useState } from "react";

export function CopyButton({ text, className = "" }: { text: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        } catch {
          // Clipboard blocked: the address is still visible to copy by hand.
        }
      }}
      className={className}
      aria-label={`Copy ${text}`}
    >
      <span className="font-mono">{text}</span>
      <span className="ml-2 text-subtle">{copied ? "Copied" : "Copy"}</span>
    </button>
  );
}
