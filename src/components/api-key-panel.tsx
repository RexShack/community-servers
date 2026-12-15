"use client";

import { useState, useTransition } from "react";
import { createApiKey } from "@/lib/claims/actions";
import { CopySnippet } from "./copy-snippet";

/** Makes an API key and shows it once. Making another replaces (and so revokes) the old one. */
export function ApiKeyPanel({ game, id, hasKey }: { game: string; id: string; hasKey: boolean }) {
  const [key, setKey] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function make() {
    if (hasKey && !key && !window.confirm("Make a new key? The current key stops working straight away.")) return;
    setError("");
    start(async () => {
      const r = await createApiKey(game, id);
      if (r.ok) setKey(r.key);
      else setError(r.error);
    });
  }

  return (
    <div className="flex flex-col gap-3">
      {key && (
        <>
          <CopySnippet label="Your API key (shown once, copy it now)" text={key} rows={1} />
          <p className="text-xs text-subtle">Keep it on your server. Anyone with it can check who has voted for you.</p>
        </>
      )}
      <button
        type="button"
        onClick={make}
        disabled={pending}
        className="self-start rounded-md border border-border-strong px-3 py-1.5 text-xs text-foreground transition hover:bg-surface-2 disabled:opacity-50"
      >
        {pending ? "Making…" : hasKey || key ? "Make a new key" : "Make an API key"}
      </button>
      {error && <p role="status" className="text-xs text-[#f87171]">{error}</p>}
    </div>
  );
}
