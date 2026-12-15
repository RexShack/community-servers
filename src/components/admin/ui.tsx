import Link from "next/link";

const MESSAGES: Record<string, [string, boolean]> = {
  saved: ["Saved.", false],
  tested: ["Test message sent. Check the channel.", false],
  testfail: ["The test didn't send. The reason is shown under the webhook's name.", true],
  badhook: ["That isn't a Discord webhook URL.", true],
  removed: ["Removed.", false],
  banned: ["That member can no longer boost or review.", false],
  unbanned: ["Ban lifted.", false],
  bad: ["That input wasn't valid.", true],
  badlink: ["The link must start with https:// or /", true],
  dismissed: ["Report dismissed.", false],
  isadmin: ["Admins can't be banned. Remove their admin access first.", true],
};

const TABS = [
  ["/admin", "Overview"],
  ["/admin/boosts", "Boosts and members"],
  ["/admin/reports", "Reports"],
  ["/admin/reviews", "Reviews"],
  ["/admin/servers", "Servers"],
  ["/admin/announcement", "Announcement"],
  ["/admin/webhooks", "Discord alerts"],
  ["/admin/admins", "Admins and log"],
];

export function AdminShell({ current, msg, children }: { current: string; msg?: string | string[]; children: React.ReactNode }) {
  const note = typeof msg === "string" && Object.hasOwn(MESSAGES, msg) ? MESSAGES[msg] : null;
  return (
    <>
      <h1 className="text-3xl font-bold">Admin</h1>
      <nav className="mt-4 flex flex-wrap gap-1 border-b border-border pb-3 text-sm">
        {TABS.map(([href, label]) => (
          <Link key={href} href={href} prefetch={false} className={`rounded-md px-3 py-1.5 ${href === current ? "bg-surface-3 text-foreground" : "text-muted hover:text-foreground"}`}>
            {label}
          </Link>
        ))}
      </nav>
      {note && (
        <p role="status" className={`mt-4 text-sm ${note[1] ? "text-[#f87171]" : "text-live"}`}>
          {note[0]}
        </p>
      )}
      <div className="mt-6 flex flex-col gap-6">{children}</div>
    </>
  );
}

export function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="overflow-hidden rounded-xl border border-border bg-surface text-sm">
      <h2 className="border-b border-border px-5 py-3.5 font-semibold">{title}</h2>
      <div className="p-5">{children}</div>
    </section>
  );
}

export function Rows({ head, rows, empty }: { head: string[]; rows: React.ReactNode[][]; empty: string }) {
  if (rows.length === 0) return <p className="text-muted">{empty}</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left">
        <thead className="text-xs text-muted">
          <tr>{head.map((h) => <th key={h} className="pb-2 pr-4 font-medium">{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t border-border">
              {r.map((c, j) => <td key={j} className="py-2 pr-4 align-middle">{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export const inputClass = "h-10 rounded-lg border border-border bg-surface-2 px-3 text-sm outline-none focus:border-border-strong";
export const buttonClass = "rounded-md border border-border-strong px-3 py-1.5 text-xs text-foreground transition hover:bg-surface-2";
export const when = (d: Date) => d.toISOString().slice(0, 16).replace("T", " ");
