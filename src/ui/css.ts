import type { CSSProperties } from "react";

const seen = new Map<string, CSSProperties>();

/** Turns the prototype's inline style text into a React style object. */
export function css(text: string): CSSProperties {
  const old = seen.get(text);
  if (old) return old;
  const out: Record<string, string> = {};
  for (const part of text.split(";")) {
    const at = part.indexOf(":");
    if (at < 0) continue;
    const name = part.slice(0, at).trim().replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());
    out[name] = part.slice(at + 1).trim();
  }
  if (seen.size > 500) seen.clear();
  seen.set(text, out as CSSProperties);
  return out as CSSProperties;
}
