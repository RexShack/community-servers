/**
 * A path on this site to send someone back to, or "/". Resolved the way a browser would, so tricks
 * such as "//host", backslashes or embedded tabs can't turn it into another site.
 */
export function safePath(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/")) return "/";
  const base = "http://site.invalid";
  const url = new URL(value, base);
  const path = url.pathname + url.search + url.hash;
  return url.origin === base && !path.startsWith("//") ? path : "/";
}
