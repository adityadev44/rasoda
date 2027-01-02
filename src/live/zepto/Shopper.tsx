"use client";
/* A made-up household shops in front of you, through the same server as a person, and each answer is checked. */
import { useRef, useState } from "react";
import { HOUSEHOLDS, PUBLIC_HOUSEHOLDS, type Household } from "@/sim/households";
import { faults } from "@/sim/score";
import { css } from "@/ui/css";
import { ask, merge, money, total, ZEPTO, type Line, type Shop } from "./shared";

const CARD = "background:#fff;border-radius:18px;padding:16px;display:flex;flex-direction:column;gap:8px";
const SMALL = "font-size:14px;line-height:19px;color:#565B6B";
type Row = { home: string; say: string; lane: string; ms: number; lines: string[]; said: string; cart: number; money: string; faults: string[] };
const secs = (ms: number) => `${(ms / 1000).toFixed(1)} s`;
const median = (all: number[]) => (all[(all.length - 1) >> 1] + all[all.length >> 1]) / 2;

export function Shopper({ shop = ZEPTO }: { shop?: Shop }) {
  const homes = shop.real ? HOUSEHOLDS : PUBLIC_HOUSEHOLDS;
  const every = homes.reduce((s, h) => s + h.turns.length, 0);
  const [rows, setRows] = useState<Row[]>([]);
  const [playing, setPlaying] = useState<Household[]>([]);
  const [now, setNow] = useState("");
  const [refused, setRefused] = useState("");
  const run = useRef(0);
  /** One household, or all of them in turn: one line at a time, each household with its own cart. */
  async function play(which: Household[]) {
    const mine = ++run.current;
    setPlaying(which); setRows([]); setRefused("");
    for (const h of which) {
      let cart: Line[] = [];
      for (const turn of h.turns) {
        setNow(turn.say);
        let row: Row;
        try {
          const got = await ask(shop, turn.say, cart.map((l) => ({ id: l.id, hindi: l.hindi, dish: l.dish || undefined, people: l.people, each: l.each })));
          const found = got.items.filter((i) => i.product);
          if (!got.compare) cart = merge(cart, got.people ? found.map((l) => ({ ...l, people: got.people })) : found, got.remove);
          const lines = found.map((i) => `${i.packs} × ${i.product!.name}`);
          row = { home: h.name, say: turn.say, lane: got.lane, ms: got.ms ?? 0, lines, said: got.stopped ?? (got.remove.length ? `Took off ${got.remove.join(", ")}` : ""), cart: cart.length, money: money(total(cart), cart[0]?.product?.currency), faults: faults(turn, got) };
        } catch (e) {
          const why = e instanceof Error ? e.message : "failed";
          // Refused is not a wrong answer: stop here, and leave the line out of the score.
          if (why.startsWith("Too many requests")) {
            if (run.current === mine) { setRefused(why); setNow(""); }
            return;
          }
          row = { home: h.name, say: turn.say, lane: "failed", ms: 0, lines: [], said: why, cart: cart.length, money: "", faults: ["the request failed"] };
        }
        if (run.current !== mine) return;
        setRows((all) => [...all, row]);
      }
    }
    setNow("");
  }
  const passed = rows.filter((r) => !r.faults.length).length;
  const failed = rows.filter((r) => r.faults.length);
  const times = rows.filter((r) => r.lane !== "failed").map((r) => r.ms).sort((a, b) => a - b);
  const planned = playing.reduce((s, h) => s + h.turns.length, 0);
  const all = playing.length === homes.length;
  return (
    <main style={css("min-height:100dvh;box-sizing:border-box;background:#1D3FB8;padding:16px 12px;font-family:'Anek Latin','Anek Devanagari',system-ui,sans-serif;color:#14161F")}>
      <div style={css("max-width:620px;margin:0 auto;display:flex;flex-direction:column;gap:12px")}>
        <section style={css(CARD)}>
          <h1 style={css("margin:0;font-size:22px")}>Watch a shopper</h1>
          <p style={css(`margin:0;${SMALL}`)}>Made-up households on the real shop. Each line goes through the same server as yours, and code checks the answer.</p>
          <button type="button" disabled={!!now} onClick={() => play(homes)} style={css("min-height:54px;border:0;border-radius:14px;background:#1D3FB8;color:#fff;font:inherit;font-size:18px;font-weight:700;cursor:pointer")}>Run all households · {every} lines</button>
          {homes.map((h) => (
            <button key={h.name} type="button" disabled={!!now} onClick={() => play([h])} style={css(`min-height:56px;padding:8px 12px;text-align:left;border-radius:14px;border:1.5px solid #1D3FB8;background:${!all && playing[0]?.name === h.name ? "#ECEFFF" : "#fff"};color:#14161F;font:inherit;cursor:pointer`)}>
              <strong style={css("font-size:17px")}>{h.name}</strong><br /><span style={css(SMALL)}>{h.about} · {h.turns.length} lines</span>
            </button>
          ))}
        </section>
        {planned > 0 && (
          <section aria-label="Scorecard" style={css(CARD)}>
            <strong role="status" style={css("font-size:20px")}>{passed} of {planned} requests passed</strong>
            <span style={css(SMALL)}>{now ? `${rows.length} of ${planned} run. Saying: “${now}”…` : `${rows.length} of ${planned} run`}{times.length > 0 && ` · typical ${secs(median(times))} · slowest ${secs(times[times.length - 1])}`}</span>
            {refused && <strong role="alert" style={css("font-size:15px;color:#B3261E")}>Stopped early, the server refused. {refused}. Lines not run: {planned - rows.length}.</strong>}
            {all && playing.map((h) => {
              const done = rows.filter((r) => r.home === h.name);
              return <span key={h.name} style={css("font-size:15px")}>{h.name}: {done.length ? `${done.filter((r) => !r.faults.length).length} of ${done.length} passed` : "not run yet"}</span>;
            })}
            {failed.map((r, i) => (
              <span key={i} style={css("font-size:15px;color:#B3261E")}>✕ {r.home}, “{r.say}”: {r.faults.join("; ")}{r.lane === "failed" && ` (${r.said})`}</span>
            ))}
          </section>
        )}
        {rows.map((r, i) => (
          <section key={i} style={css(CARD)}>
            {all && <span style={css(SMALL)}>{r.home}</span>}
            <strong style={css("font-size:17px")}>“{r.say}”</strong>
            <span style={css(SMALL)}>{r.lane} · {(r.ms / 1000).toFixed(1)} s · cart {r.cart} items {r.money}</span>
            {r.lines.map((l) => <span key={l} style={css("font-size:15px")}>{l}</span>)}
            {r.said && <span style={css("font-size:15px")}>{r.said}</span>}
            <strong style={css(`font-size:15px;color:${r.faults.length ? "#B3261E" : "#1B6E3C"}`)}>{r.faults.length ? `✕ ${r.faults.join("; ")}` : "✓ Passed its checks"}</strong>
          </section>
        ))}
        <a href={shop.base} style={css("color:#fff;font-weight:600;text-align:center;min-height:44px")}>Shop yourself</a>
      </div>
    </main>
  );
}
