import { CopySnippet } from "./copy-snippet";
import { absoluteUrl } from "@/lib/site";
import type { GameId } from "@/lib/games";

/** Copy-paste badge and widget code for a server's owner (or anyone who wants to link to it). */
export function ShareEmbed({ game, id, name }: { game: GameId; id: string; name: string }) {
  const page = absoluteUrl(`/${game}/${id}`);
  const badge = absoluteUrl(`/badge/${game}/${id}.svg`);
  const widget = absoluteUrl(`/embed/${game}/${id}`);
  const alt = `${name} on GGShard`.replace(/["<>&]/g, "");
  return (
    <details className="group mt-6 overflow-hidden rounded-xl border border-border bg-surface">
      <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-3.5 text-sm font-semibold">
        <span>Add a live badge or widget to your site</span>
        <span className="text-xs font-normal text-muted"><span className="inline-block transition group-open:rotate-180">▾</span></span>
      </summary>
      <div className="flex flex-col gap-5 border-t border-border p-5">
        <div className="flex flex-wrap items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/badge/${game}/${id}.svg`} alt={alt} height={20} />
          <span className="text-xs text-subtle">Updates every few minutes</span>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <CopySnippet label="Markdown (GitHub README)" text={`[![${alt}](${badge})](${page})`} rows={3} />
          <CopySnippet label="HTML" text={`<a href="${page}"><img src="${badge}" alt="${alt}"></a>`} rows={3} />
          <CopySnippet label="BBCode (forums)" text={`[url=${page}][img]${badge}[/img][/url]`} rows={3} />
        </div>
        <CopySnippet
          label="Widget with a Join button (iframe)"
          text={`<iframe src="${widget}" width="320" height="130" style="border:0" loading="lazy" title="${alt}"></iframe>`}
          rows={3}
        />
      </div>
    </details>
  );
}
