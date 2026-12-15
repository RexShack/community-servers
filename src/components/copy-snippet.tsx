"use client";

import { useState } from "react";

/** A labelled block of text (code, config line, embed snippet) with a Copy button. */
export function CopySnippet({ label, text, rows = 2 }: { label?: string; text: string; rows?: number }) {
  const [copied, setCopied] = useState(false);
  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-3">
        {label ? <span className="text-xs font-medium text-muted">{label}</span> : <span />}
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(text);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            } catch {
              // Clipboard blocked: the text is selectable in the box.
            }
          }}
          className="rounded-md border border-border-strong px-2.5 py-1 text-xs transition hover:bg-surface-2"
        >
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <textarea
        readOnly
        value={text}
        rows={rows}
        aria-label={label ?? "Text to copy"}
        onFocus={(e) => e.currentTarget.select()}
        className="w-full resize-none rounded-lg border border-border bg-surface-2 p-2.5 font-mono text-xs leading-relaxed text-muted outline-none focus:border-border-strong"
      />
    </div>
  );
}
