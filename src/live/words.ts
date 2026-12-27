/** Joins what the browser has heard so far. Chrome on Android sends every result again with one more word, so repeats are dropped. */
export function joinWords(parts: string[]): string {
  const out: string[] = [];
  for (const part of parts) {
    const text = part.replace(/\s+/g, " ").trim(), before = out.at(-1);
    if (!text) continue;
    if (before && `${text} `.startsWith(`${before} `)) out[out.length - 1] = text;
    else out.push(text);
  }
  return out.join(" ").slice(0, 300);
}
