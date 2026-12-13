"use client";

/** A submit button that asks first. */
export function ConfirmButton({ ask, className, children }: { ask: string; className: string; children: React.ReactNode }) {
  return (
    <button className={className} onClick={(e) => { if (!window.confirm(ask)) e.preventDefault(); }}>
      {children}
    </button>
  );
}
