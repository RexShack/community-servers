import Link from "next/link";
import type { ReactNode } from "react";
import { LEGAL_UPDATED } from "@/lib/legal";

/** Shared layout for the Terms and Privacy pages: a title, the last-updated date, a contents list and the text. */
export function LegalPage({
  title,
  intro,
  sections,
  other,
}: {
  title: string;
  intro: ReactNode;
  sections: { id: string; title: string; body: ReactNode }[];
  other: { href: string; label: string };
}) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <p className="font-mono text-xs uppercase tracking-wider text-subtle">Legal</p>
      <h1 className="mt-2 text-3xl font-bold">{title}</h1>
      <p className="mt-2 text-sm text-muted">Last updated {LEGAL_UPDATED}</p>
      <div className="legal mt-6">{intro}</div>
      <nav aria-label="Contents" className="mt-8 rounded-xl border border-border bg-surface p-5">
        <p className="text-sm font-medium">Contents</p>
        <ol className="mt-3 grid gap-1.5 text-sm text-muted sm:grid-cols-2">
          {sections.map((s, i) => (
            <li key={s.id}>
              <a href={`#${s.id}`} className="hover:text-foreground">
                {i + 1}. {s.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>
      <div className="legal mt-10">
        {sections.map((s, i) => (
          <section key={s.id} id={s.id} className="scroll-mt-20">
            <h2>
              {i + 1}. {s.title}
            </h2>
            {s.body}
          </section>
        ))}
      </div>
      <p className="mt-12 border-t border-border pt-6 text-sm text-muted">
        See also our{" "}
        <Link href={other.href} className="text-foreground underline underline-offset-4 hover:text-accent">
          {other.label}
        </Link>
        .
      </p>
    </div>
  );
}
