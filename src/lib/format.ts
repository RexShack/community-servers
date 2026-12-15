/** Strip FiveM ^0-^9 colour codes, RedM ~x~ formatting and control characters from server names. */
export function cleanText(input: string | undefined | null): string {
  if (!input) return "";
  return input
    .replace(/\^[0-9]/g, "")
    .replace(/~[a-zA-Z0-9_]*~/g, "")
    .replace(/[\u0000-\u001f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function formatNumber(n: number) {
  return new Intl.NumberFormat("en-GB").format(n);
}

export function langOf(locale: string) {
  return locale.split(/[-_]/)[0]?.toLowerCase() ?? "";
}

const displayNames = new Intl.DisplayNames(["en"], { type: "language" });
export function langName(code: string) {
  if (!code) return "";
  try {
    return displayNames.of(code) ?? code.toUpperCase();
  } catch {
    return code.toUpperCase();
  }
}
