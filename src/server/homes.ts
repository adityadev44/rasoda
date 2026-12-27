/* A home and its links. The home's code is Kokilaben's own key. Rashi only ever gets a link code, which starts with "r-". */
import { randomBytes } from "node:crypto";
import { CODE } from "../core/messages";
import { MORE } from "../core/products";
import { indiaDay } from "../core/dates";
import { db } from "./db";

export const isLink = (code: string) => code.startsWith("r-");
export const isHome = (code: string) => CODE.test(code) && !isLink(code);

/* ---- the saved screen ---- */
/** `by` is the page that saved it, so a page can tell its own save from another phone's. */
export type Kept = { state: unknown; rev: number; by: string };
/** The saved home, `none` if there isn't one, or null if the database is away. */
export async function getHome(code: string): Promise<(Partial<Kept> & { left: Record<string, number> }) | null> {
  const rows = await db<{ state: unknown; rev: number | null; by: string | null; taken: Record<string, number> | null }>(
    `select h.state, h.rev, h.state->>'by' by, (select jsonb_object_agg(product, packs) from taken where home = $1 and day = $2) taken from (select 1) one left join homes h on h.code = $1`, [code, indiaDay()]);
  if (!rows) return null;
  const { state, rev, by, taken } = rows[0];
  return { ...(rev ? { state, rev, by: by ?? "" } : {}), left: left(taken ?? {}) };
}
/** Only what has been touched today, so the answer stays small. */
export const left = (taken: Record<string, number>) => Object.fromEntries(Object.entries(taken).filter(([id]) => MORE[id]).map(([id, n]) => [id, Math.max(0, MORE[id].stock - n)]));

/** Saves over `rev`. If another phone saved first, gives back that one instead. */
export async function putHome(code: string, state: string, rev: number, by = ""): Promise<{ rev: number } | Kept | null> {
  const saved = await db<{ rev: number }>(
    rev ? "update homes set state = $2::jsonb || jsonb_build_object('by', $4::text), rev = rev + 1, updated_at = now() where code = $1 and rev = $3 returning rev"
      : "insert into homes (code, state) select $1, $2::jsonb || jsonb_build_object('by', $4::text) where $3::int = 0 on conflict (code) do nothing returning rev", [code, state, rev, by]);
  if (!saved) return null;
  if (saved.length) return { rev: saved[0].rev };
  const now = await db<Kept>("select state, rev, coalesce(state->>'by', '') by from homes where code = $1", [code]);
  if (!now) return null;
  return now[0] ?? putHome(code, state, 0, by);
}
/** "Start over": no past orders, and full shelves. The link to Rashi's phone stays. */
export const clearHome = async (code: string) => !!(await db("with t as (delete from taken where home = $1) delete from orders where home = $1", [code]));

/* ---- Rashi's link ---- */
export type Link = { link: string; opened: boolean };
export async function getLink(home: string): Promise<Link | "none" | null> {
  const rows = await db<{ token: string; opened: boolean }>("select token, opened_at is not null opened from cook_links where home = $1 and ended_at is null", [home]);
  return rows && (rows[0] ? { link: rows[0].token, opened: rows[0].opened } : "none");
}
/** Gives the home's link, or a new one that ends the old. */
export async function makeLink(home: string, replace: boolean): Promise<Link | null> {
  if (replace) {
    const ended = await db<{ token: string }>("update cook_links set ended_at = now() where home = $1 and ended_at is null returning token", [home]);
    if (!ended) return null;
    ended.forEach((r) => seen.delete(r.token));
  }
  await db("insert into cook_links (token, home) values ($1, $2) on conflict (home) where ended_at is null do nothing", [`r-${randomBytes(9).toString("hex")}`, home]);
  const got = await getLink(home);
  return got === "none" ? null : got;
}

const seen = new Map<string, { home: string; until: number }>();
/** The home behind a link. "ended" if it was replaced or never existed, null if the database is away. */
export async function homeOf(link: string): Promise<string | "ended" | null> {
  const kept = seen.get(link);
  if (kept && kept.until > Date.now()) return kept.home;
  const rows = await db<{ home: string }>("update cook_links set opened_at = coalesce(opened_at, now()) where token = $1 and ended_at is null returning home", [link]);
  if (!rows) return kept?.home ?? null;
  if (!rows[0]) { seen.delete(link); return "ended"; }
  if (seen.size > 5000) seen.clear();
  seen.set(link, { home: rows[0].home, until: Date.now() + 5000 });
  return rows[0].home;
}
