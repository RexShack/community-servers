"use client";

import { useState, useTransition } from "react";
import { reportServer } from "@/lib/reports/actions";
import { REPORT_MAX_LENGTH, REPORT_MIN_LENGTH } from "@/lib/reports/config";
import { DISCORD_URL } from "@/lib/site";

/** "Report this server" link that opens a form. A reason is required. */
export function ReportButton({ game, id }: { game: string; id: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [join, setJoin] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const [sent, setSent] = useState(false);
  const [pending, start] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    start(async () => {
      const r = await reportServer(game, id, reason);
      setJoin(!r.ok && Boolean(r.joinDiscord));
      if (r.ok) {
        setSent(true);
        setReason("");
        setOpen(false);
        setMessage({ text: "Thanks, your report has been sent to the admins.", error: false });
      } else {
        setMessage({ text: r.error, error: true });
      }
    });
  }

  return (
    <div className="mt-6 text-sm">
      {!open && (
        <button
          type="button"
          onClick={() => {
            setOpen(true);
            setMessage(null);
          }}
          disabled={sent}
          className="text-xs text-muted underline underline-offset-2 hover:text-foreground disabled:no-underline disabled:opacity-60"
        >
          {sent ? "Reported" : "Report this server"}
        </button>
      )}
      {open && (
        <form onSubmit={submit} className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-5">
          <label htmlFor="report-reason" className="font-semibold">
            Report this server
          </label>
          <p className="text-xs text-muted">Tell the admins what is wrong. A reason is required.</p>
          <textarea
            id="report-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            required
            minLength={REPORT_MIN_LENGTH}
            maxLength={REPORT_MAX_LENGTH}
            rows={4}
            placeholder="For example: fake player count, scam, offensive content"
            className="w-full resize-y rounded-lg border border-border bg-surface-2 p-3 text-sm outline-none focus:border-border-strong"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-subtle">
              {reason.length}/{REPORT_MAX_LENGTH} · at least {REPORT_MIN_LENGTH} characters
            </span>
            <span className="flex items-center gap-3">
              <button type="button" onClick={() => setOpen(false)} disabled={pending} className="text-xs text-muted underline underline-offset-2 hover:text-foreground">
                Cancel
              </button>
              <button disabled={pending || reason.trim().length < REPORT_MIN_LENGTH} className="shard btn-primary px-5 py-2.5 text-sm transition disabled:cursor-not-allowed disabled:opacity-50">
                {pending ? "Sending…" : "Send report"}
              </button>
            </span>
          </div>
        </form>
      )}
      {message && (
        <p role="status" className={`mt-2 text-xs ${message.error ? "text-[#f87171]" : "text-live"}`}>
          {message.text}{" "}
          {join && (
            <a href={DISCORD_URL} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
              Join here
            </a>
          )}
        </p>
      )}
    </div>
  );
}
