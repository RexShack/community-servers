/** Strip FiveM ^0-^9 colour codes and RedM ~x~ formatting from server names. */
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
