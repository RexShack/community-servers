export function Logo({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="var(--accent)" />
      <rect x="7" y="17" width="4.5" height="8" rx="1.2" fill="#0b0c0e" />
      <rect x="13.75" y="8" width="4.5" height="17" rx="1.2" fill="#0b0c0e" />
      <rect x="20.5" y="12.5" width="4.5" height="12.5" rx="1.2" fill="#0b0c0e" />
    </svg>
  );
}
