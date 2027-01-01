/* What this account has ordered before, from Zepto's own record. It answers in plain text. */
export type Past = { name: string; times: number };
export const parsePast = (text: string): Past[] =>
  [...text.matchAll(/^\s*\d+\.\s+(.+?)\s+\(ordered[^\d)]*(\d+)[^)]*\)\s*$/gm)].map((m) => ({ name: m[1].trim(), times: Number(m[2]) }));
